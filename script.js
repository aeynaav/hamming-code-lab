const $ = (id) => document.getElementById(id);

const state = {
  parityMode: "even",
  oddParity: false,
  detectorBits: []
};

function setText(id, text) {
  $(id).textContent = text;
}

function makeBits(containerId, bits, options = {}) {
  const container = $(containerId);
  container.replaceChildren();

  bits.forEach((bit, index) => {
    const position = index + 1;
    const isParity = Hamming.isPowerOfTwo(position);
    const cell = document.createElement("div");
    cell.className = `cell ${isParity ? "parity" : "data"}`;
    cell.dataset.position = position;

    if (options.clickable) {
      cell.tabIndex = 0;
      cell.setAttribute("role", "button");
      cell.setAttribute("aria-label", `Bit at position ${position}, currently ${bit}. Activate to flip.`);
      cell.addEventListener("click", () => {
        state.detectorBits[position - 1] = state.detectorBits[position - 1] === "1" ? "0" : "1";
        renderDetector(false);
      });
      cell.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          cell.click();
        }
      });
    }

    const value = document.createElement("span");
    value.className = "v";
    value.textContent = bit;

    const label = document.createElement("span");
    label.className = "n";
    label.textContent = isParity ? `P${position}` : `#${position}`;

    cell.append(value, label);
    container.appendChild(cell);
  });
}

function highlightParity(position) {
  const grid = $("encGrid");
  grid.querySelectorAll(".cell").forEach((cell) => {
    cell.classList.remove("selected", "covered");
  });

  const selected = grid.querySelector(`[data-position="${position}"]`);
  if (selected) selected.classList.add("selected");

  Hamming.positionsForParity(position).forEach((coveredPosition) => {
    if (coveredPosition <= grid.children.length) {
      grid.children[coveredPosition - 1].classList.add("covered");
    }
  });

  const data = $("dataInput").value.trim();
  const result = Hamming.encodeHamming(data, state.oddParity);
  const index = position - 1;
  const ones = Hamming.positionsForParity(position)
    .filter((p) => p <= result.total && p !== position)
    .reduce((count, p) => count + (result.code[p - 1] === "1" ? 1 : 0), 0);

  const required = state.oddParity ? "odd" : "even";
  setText(
    "parityNote",
    `P${position} checks positions ${Hamming.positionsForParity(position).filter((p) => p <= result.total).join(", ")}. ` +
    `The other checked bits contain ${ones} one${ones === 1 ? "" : "s"}, so P${position} is set to ${result.code[index]} ` +
    `to keep ${required} parity.`
  );
}

function generateCode() {
  const input = $("dataInput").value.trim();
  setText("encError", "");
  $("encOutput").hidden = true;

  if (!/^[01]+$/.test(input)) {
    setText("encError", "Enter data containing only 0 and 1.");
    return;
  }
  if (input.length < 4 || input.length > 26) {
    setText("encError", "Enter between 4 and 26 data bits.");
    return;
  }

  state.oddParity = $("oddToggle").checked;
  state.parityMode = state.oddParity ? "odd" : "even";
  setText("detMode", state.parityMode);

  const result = Hamming.encodeHamming(input, state.oddParity);
  $("encOutput").hidden = false;

  const original = $("origBits");
  original.replaceChildren();
  input.split("").forEach((bit) => {
    const span = document.createElement("span");
    span.className = "obit";
    span.textContent = bit;
    original.appendChild(span);
  });

  makeBits("encGrid", result.code.split(""));
  setText("effText", `${Math.round((input.length / result.total) * 1000) / 10}%`);
  setText("dSize", `${result.total} bits`);
  setText("dParity", `${result.r} bits`);
  setText("dData", `${input.length} bits`);
  setText("dMode", `${state.parityMode} parity`);
  setText("parityNote", "Click a parity bit to see the positions it checks.");

  result.parityPositions.forEach((position) => {
    const cell = $("encGrid").children[position - 1];
    cell.style.cursor = "pointer";
    cell.tabIndex = 0;
    cell.setAttribute("role", "button");
    cell.setAttribute("aria-label", `Show P${position} parity calculation`);
    cell.addEventListener("click", () => highlightParity(position));
    cell.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        highlightParity(position);
      }
    });
  });

  $("errorInput").value = result.code;
  renderDetector(false);
}

function renderDetector(showResult) {
  setText("detError", "");
  const input = $("errorInput").value.trim();

  if (!/^[01]+$/.test(input)) {
    $("detOutput").hidden = true;
    $("fixBtn").disabled = true;
    setText("detError", "Enter a Hamming code containing only 0 and 1.");
    return;
  }
  if (input.length < 3 || input.length > 31) {
    $("detOutput").hidden = true;
    $("fixBtn").disabled = true;
    setText("detError", "Enter between 3 and 31 code bits.");
    return;
  }

  if (state.detectorBits.length !== input.length) {
    state.detectorBits = input.split("");
  }

  const bits = state.detectorBits;
  $("detOutput").hidden = false;
  makeBits("detGrid", bits, { clickable: true });
  setText("detMode", state.parityMode);

  if (showResult) {
    const result = Hamming.syndromeForCode(bits.join(""), state.oddParity);
    const chips = document.createElement("div");
    chips.className = "chips";
    result.checks.forEach((check) => {
      const chip = document.createElement("span");
      chip.className = `chip ${check.failed ? "fail" : "ok"}`;
      chip.textContent = `P${check.parityPosition}: ${check.failed ? "failed" : "passed"}`;
      chips.appendChild(chip);
    });

    const message = document.createElement("p");
    message.className = "result";
    if (result.syndrome === 0) {
      message.textContent = "No error detected. The Hamming code has correct parity.";
      $("fixBtn").disabled = true;
    } else if (result.syndrome <= bits.length) {
      message.textContent = `Error detected at position ${result.syndrome}.`;
      $("fixBtn").disabled = false;

      const wrong = $("detGrid").children[result.syndrome - 1];
      wrong.style.background = "#e0433f";
      wrong.style.borderColor = "#e0433f";
      wrong.querySelectorAll("span").forEach((span) => (span.style.color = "#fff"));
    } else {
      message.textContent = "The checks indicate an invalid or double-bit error pattern.";
      $("fixBtn").disabled = true;
    }

    $("detResult").replaceChildren(chips, message);
  } else {
    $("detResult").replaceChildren();
    $("fixBtn").disabled = true;
  }
}

function checkError() {
  const input = $("errorInput").value.trim();
  if (/^[01]+$/.test(input)) state.detectorBits = input.split("");
  renderDetector(true);
}

function correctError() {
  const result = Hamming.syndromeForCode(state.detectorBits.join(""), state.oddParity);
  if (result.syndrome > 0 && result.syndrome <= state.detectorBits.length) {
    const position = result.syndrome - 1;
    state.detectorBits[position] = state.detectorBits[position] === "1" ? "0" : "1";
    $("errorInput").value = state.detectorBits.join("");

    renderDetector(true);

    const fixed = $("detGrid").children[position];
    fixed.style.background = "#2eaa66";
    fixed.style.borderColor = "#2eaa66";
    fixed.querySelectorAll("span").forEach((s) => (s.style.color = "#fff"));
  }
}

$("generateBtn").addEventListener("click", generateCode);
$("oddToggle").addEventListener("change", generateCode);
$("sendBtn").addEventListener("click", () => {
  $("detector").scrollIntoView({ behavior: "smooth" });
  $("errorInput").focus();
});
$("checkBtn").addEventListener("click", checkError);
$("fixBtn").addEventListener("click", correctError);
$("randomBtn").addEventListener("click", () => {
  const length = 4 + Math.floor(Math.random() * 23);
  $("dataInput").value = Array.from({ length }, () => Math.random() < 0.5 ? "0" : "1").join("");
  generateCode();
});
$("dataInput").addEventListener("keydown", (event) => {
  if (event.key === "Enter") generateCode();
});
$("errorInput").addEventListener("keydown", (event) => {
  if (event.key === "Enter") checkError();
});

generateCode();
