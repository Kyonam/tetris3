'use server';

export async function getRankings() {
  const url = process.env.NEXT_PUBLIC_GOOGLE_APPS_SCRTPT_URL; // Server-side has no prefix requirement, but user defined it this way
  if (!url) return [];

  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error('Network response was not ok');
    const data = await res.json();
    
    // Sort by finishtime (format M:SS)
    const sorted = data.sort((a: any, b: any) => {
      const parse = (t: string) => {
        if (!t || typeof t !== 'string' || !t.includes(':')) return 9999;
        const [m, s] = t.split(':').map(Number);
        return m * 60 + s;
      };
      return parse(a.finishtime) - parse(b.finishtime);
    });
    
    return sorted;
  } catch (err) {
    console.error('Server Action Error:', err);
    return [];
  }
}

export async function saveRecord(name: string, finishtime: string) {
  const url = process.env.NEXT_PUBLIC_GOOGLE_APPS_SCRTPT_URL;
  if (!url) return;

  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, finishtime }),
    });
  } catch (err) {
    console.error('Save Action Error:', err);
  }
}
