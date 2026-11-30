import { usePath } from "./lib/router";
import Home from "./pages/Home";
import WriteupList from "./pages/WriteupList";
import WriteupPost from "./pages/WriteupPost";

export default function App() {
  const path = usePath().replace(/\/+$/, "") || "/";

  if (path === "/writeups") return <WriteupList />;
  const m = path.match(/^\/writeups\/([\w-]+)$/);
  if (m) return <WriteupPost key={m[1]} slug={m[1]} />;
  return <Home />;
}
