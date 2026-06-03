import { useEffect, useState } from "react";
import { getTree } from "./api.js";

export function useTree() {
  const [state, setState] = useState({ loading: true, mock: false, root: null });

  useEffect(() => {
    let alive = true;
    getTree().then((res) => {
      if (alive) setState({ loading: false, mock: res.mock, root: res.root });
    });
    return () => {
      alive = false;
    };
  }, []);

  return state;
}
