async function test() {
  try {
    const res = await fetch("https://xauusd-websocket.vercel.app/api/xauusd/stream");
    console.log("Status:", res.status);
    console.log("Content-Type:", res.headers.get("content-type"));
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    for (let i = 0; i < 5; i++) {
      const { done, value } = await reader.read();
      if (done) break;
      console.log("DATA:", decoder.decode(value));
    }
  } catch (e) {
    console.error("Error:", e);
  }
}
test();
