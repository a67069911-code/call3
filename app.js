(function () {
  const display = document.getElementById("display");
  const sub = document.getElementById("sub");
  const historyEl = document.getElementById("history");

  let current = "0";
  let stored = null;
  let pendingOp = null;
  let fresh = true;

  const MAX_DIGITS = 14;

  function formatMain(s) {
    if (s === "" || s === "-") return s || "0";
    const neg = s.startsWith("-");
    const raw = neg ? s.slice(1) : s;
    const parts = raw.split(".");
    const intPart = parts[0] || "0";
    const dec = parts[1];
    const withSep = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    const out = dec !== undefined ? `${withSep},${dec}` : withSep;
    return neg ? `−${out}` : out;
  }

  function opSymbol(op) {
    if (op === "*") return "×";
    if (op === "/") return "÷";
    if (op === "-") return "−";
    if (op === "+") return "+";
    return op;
  }

  function updateSub() {
    if (stored !== null && pendingOp && !fresh) {
      sub.textContent = `${formatMain(stored)} ${opSymbol(pendingOp)}`;
    } else if (stored !== null && pendingOp && fresh) {
      sub.textContent = `${formatMain(stored)} ${opSymbol(pendingOp)}`;
    } else {
      sub.textContent = "";
    }
  }

  function render() {
    display.textContent = formatMain(current);
    updateSub();
  }

  function pushHistory(line) {
    historyEl.textContent = line;
  }

  function toNumber() {
    const n = parseFloat(current.replace(",", "."));
    return Number.isFinite(n) ? n : 0;
  }

  function applyOp(a, b, op) {
    switch (op) {
      case "+":
        return a + b;
      case "-":
        return a - b;
      case "*":
        return a * b;
      case "/":
        return b === 0 ? NaN : a / b;
      default:
        return b;
    }
  }

  function truncateResult(n) {
    if (!Number.isFinite(n)) return "Ошибка";
    const s = String(n);
    if (s.replace("-", "").replace(".", "").length <= MAX_DIGITS) {
      const rounded = Math.round(n * 1e12) / 1e12;
      return String(rounded);
    }
    return n.toPrecision(MAX_DIGITS);
  }

  function normalizeCurrent(str) {
    return str.replace(".", ",");
  }

  function digit(d) {
    if (fresh) {
      current = d === "0" ? "0" : d;
      fresh = false;
    } else {
      if (current === "0" && d !== "0") current = d;
      else if (current === "-0") current = "-" + d;
      else {
        const test = current.replace(",", ".") + d;
        if (test.replace("-", "").replace(".", "").length > MAX_DIGITS) return;
        current = normalizeCurrent(test.replace(".", ","));
      }
    }
    render();
  }

  function decimal() {
    const base = fresh ? "0" : current;
    fresh = false;
    if (base.includes(",")) return;
    current = base + ",";
    render();
  }

  function clearAll() {
    current = "0";
    stored = null;
    pendingOp = null;
    fresh = true;
    historyEl.textContent = "";
    render();
  }

  function backspace() {
    if (fresh) return;
    if (current.length <= 1 || (current.length === 2 && current.startsWith("-"))) {
      current = "0";
      fresh = true;
    } else {
      current = current.slice(0, -1);
    }
    render();
  }

  function negate() {
    if (current === "0" || current === "0,") return;
    if (current.startsWith("-")) current = current.slice(1);
    else current = "-" + current;
    fresh = false;
    render();
  }

  function percent() {
    const n = toNumber() / 100;
    current = String(n).replace(".", ",");
    fresh = true;
    render();
  }

  function commitPending() {
    if (stored === null || pendingOp === null) return;
    const a = parseFloat(String(stored).replace(",", "."));
    const b = toNumber();
    const r = applyOp(a, b, pendingOp);
    const label = `${formatMain(stored)} ${opSymbol(pendingOp)} ${formatMain(current)} =`;
    if (!Number.isFinite(r)) {
      pushHistory(label + " —");
      clearAll();
      display.textContent = "Ошибка";
      return;
    }
    const next = truncateResult(r).replace(".", ",");
    pushHistory(`${label} ${formatMain(next)}`);
    current = next;
    stored = null;
    pendingOp = null;
    fresh = true;
    render();
  }

  function setOperator(op) {
    if (stored !== null && pendingOp !== null && !fresh) {
      const a = parseFloat(String(stored).replace(",", "."));
      const b = toNumber();
      const r = applyOp(a, b, pendingOp);
      if (!Number.isFinite(r)) {
        clearAll();
        display.textContent = "Ошибка";
        return;
      }
      const next = truncateResult(r).replace(".", ",");
      stored = next;
      current = next;
      fresh = true;
    } else if (stored === null) {
      stored = current;
      fresh = true;
    }
    pendingOp = op;
    render();
  }

  function equals() {
    if (stored === null || pendingOp === null) return;
    commitPending();
  }

  document.querySelector(".keys").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const act = btn.dataset.action;
    if (act === "digit") digit(btn.dataset.value);
    else if (act === "decimal") decimal();
    else if (act === "clear") clearAll();
    else if (act === "backspace") backspace();
    else if (act === "sign") negate();
    else if (act === "percent") percent();
    else if (act === "operator") setOperator(btn.dataset.value);
    else if (act === "equals") equals();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key >= "0" && e.key <= "9") {
      e.preventDefault();
      digit(e.key);
    } else if (e.key === "." || e.key === ",") {
      e.preventDefault();
      decimal();
    } else if (e.key === "Enter" || e.key === "=") {
      e.preventDefault();
      equals();
    } else if (e.key === "Escape") {
      e.preventDefault();
      clearAll();
    } else if (e.key === "Backspace") {
      e.preventDefault();
      backspace();
    } else if (e.key === "+" || e.key === "-") {
      e.preventDefault();
      if (
        e.key === "-" &&
        stored === null &&
        pendingOp === null &&
        fresh &&
        (current === "0" || current === "0,")
      ) {
        current = "-0";
        fresh = false;
        render();
      } else if (e.key === "+") {
        setOperator("+");
      } else {
        setOperator("-");
      }
    } else if (e.key === "*") {
      e.preventDefault();
      setOperator("*");
    } else if (e.key === "/") {
      e.preventDefault();
      setOperator("/");
    } else if (e.key === "%") {
      e.preventDefault();
      percent();
    }
  });

  render();
})();
