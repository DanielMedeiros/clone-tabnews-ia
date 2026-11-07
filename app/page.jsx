export default function Home() {
  const names = ["Daniel", "Gisele", "Vítor", "Godzilla"];

  return (
    <main
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "100vh",
        backgroundColor: "#f4f4f9",
        fontFamily: "Arial, Helvetica, sans-serif",
      }}
    >
      <ul style={{ listStyle: "none", padding: 0, textAlign: "center" }}>
        {names.map((name) => (
          <li
            key={name}
            style={{
              fontSize: "1.5rem",
              margin: "12px 0",
              textTransform: "uppercase",
              fontWeight: 600,
              letterSpacing: "1px",
              color: "#333",
            }}
          >
            {name}
          </li>
        ))}
      </ul>
    </main>
  );
}

