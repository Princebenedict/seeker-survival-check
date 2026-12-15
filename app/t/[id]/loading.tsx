export default function Loading() {
  return (
    <main className="shell res" aria-busy="true">
      <div className="rtop">
        <span className="iconbtn sk" />
        <div className="who">
          <span className="ph sk" />
          <span className="sk" style={{ width: 120, height: 18, borderRadius: 9 }} />
        </div>
      </div>
      <p className="loadmsg" role="status">Comparing against the top 1,250 tokens</p>
      <div className="grid wait" aria-hidden="true">
        {Array.from({ length: 100 }, (_, i) => (
          <i key={i} style={{ ["--d" as string]: `${((i % 10) + Math.floor(i / 10)) * 70}ms` }} />
        ))}
      </div>
    </main>
  );
}
