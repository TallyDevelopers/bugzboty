"""
Bunny Snatcher — Discord self-archiver.

Listens in any server the bot shares with you and archives every message
(and photo / attachment) you post into Supabase:
  - text + metadata  -> discord.snatched_messages table
  - attachments       -> 'discord-snatched' Storage bucket (private)

Runs as a long-lived process (your Mac or a VPS). Not for Vercel — Discord
bots need a persistent gateway connection.
"""

import os
import asyncio
import mimetypes

import aiohttp
import discord
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

DISCORD_TOKEN = os.environ["DISCORD_TOKEN"]
# Accounts to archive. Comma-separated. Match by numeric id and/or username (@handle).
TARGET_USER_IDS = {x.strip() for x in os.environ.get("TARGET_USER_IDS", "").split(",") if x.strip()}
TARGET_USERNAMES = {x.strip().lower() for x in os.environ.get("TARGET_USERNAMES", "").split(",") if x.strip()}
BLOCKED_USER_IDS = {x.strip() for x in os.environ.get("BLOCKED_USER_IDS", "").split(",") if x.strip()}
BLOCKED_USERNAMES = {x.strip().lower() for x in os.environ.get("BLOCKED_USERNAMES", "").split(",") if x.strip()}
SUPABASE_URL = os.environ["SUPABASE_URL"]
SUPABASE_SERVICE_ROLE_KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
BUCKET = os.environ.get("SUPABASE_BUCKET", "discord-snatched")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

intents = discord.Intents.default()
intents.message_content = True          # required to read message text
client = discord.Client(intents=intents)


async def upload_attachment(session: aiohttp.ClientSession, message: discord.Message,
                            attachment: discord.Attachment) -> dict:
    """Download an attachment and push it into the private Storage bucket."""
    storage_path = f"{message.author.id}/{message.id}/{attachment.filename}"
    async with session.get(attachment.url) as resp:
        resp.raise_for_status()
        data = await resp.read()

    content_type = (attachment.content_type
                    or mimetypes.guess_type(attachment.filename)[0]
                    or "application/octet-stream")

    # supabase-py storage client is sync; run it off the event loop.
    await asyncio.to_thread(
        supabase.storage.from_(BUCKET).upload,
        storage_path,
        data,
        {"content-type": content_type, "upsert": "true"},
    )

    return {
        "filename": attachment.filename,
        "storage_path": storage_path,
        "content_type": content_type,
        "size": attachment.size,
    }


def is_target(author: discord.abc.User) -> bool:
    """Match any of the accounts we're archiving, by numeric id or username."""
    if str(author.id) in BLOCKED_USER_IDS:
        return False
    if author.name.lower() in BLOCKED_USERNAMES:
        return False
    if str(author.id) in TARGET_USER_IDS:
        return True
    if author.name.lower() in TARGET_USERNAMES:
        return True
    return False


@client.event
async def on_ready():
    who = ", ".join(sorted(TARGET_USER_IDS | {f"@{u}" for u in TARGET_USERNAMES})) or "(nobody)"
    print(f"Snatcher online as {client.user} — archiving {who}")
    if not TARGET_USER_IDS and not TARGET_USERNAMES:
        print("  ! WARNING: no TARGET_USER_IDS or TARGET_USERNAMES set")
    print(f"[guilds] in {len(client.guilds)} server(s):")
    for g in client.guilds:
        chans = [c.name for c in g.text_channels]
        print(f"  - {g.name} (id={g.id}) text channels visible: {chans}")


@client.event
async def on_message(message: discord.Message):
    print(f"[seen] guild={getattr(message.guild,'name',None)} "
          f"#{getattr(message.channel,'name','DM')} "
          f"author={message.author.name}({message.author.id}) "
          f"target={is_target(message.author)} "
          f"text={message.clean_content!r} files={len(message.attachments)}")
    if not is_target(message.author):
        return

    attachments = []
    if message.attachments:
        async with aiohttp.ClientSession() as session:
            for att in message.attachments:
                try:
                    attachments.append(await upload_attachment(session, message, att))
                except Exception as e:
                    print(f"  ! failed to upload {att.filename}: {e}")

    row = {
        "message_id": str(message.id),
        "author_id": str(message.author.id),
        "author_name": message.author.display_name,
        "channel_id": str(message.channel.id),
        "channel_name": getattr(message.channel, "name", "DM"),
        "content": message.clean_content,
        "attachments": attachments,
        "sent_at": message.created_at.isoformat(),
    }

    try:
        # upsert on message_id so re-runs don't duplicate
        await asyncio.to_thread(
            lambda: supabase
            .table("snatched_messages")
            .upsert(row, on_conflict="message_id")
            .execute()
        )
        print(f"snatched {message.id}: {len(message.content)} chars, "
              f"{len(attachments)} file(s)")
    except Exception as e:
        print(f"  ! failed to save message {message.id}: {e}")


if __name__ == "__main__":
    client.run(DISCORD_TOKEN)
