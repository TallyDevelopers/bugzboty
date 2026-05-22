export const metadata = {
  title: "Bunny Snatcher",
  description: "Personal Discord archive",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          fontFamily:
            "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
          background: "#0f0f12",
          color: "#e8e8ec",
        }}
      >
        {children}
      </body>
    </html>
  );
}
