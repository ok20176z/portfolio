/* About page: an optional little game. The letters of the name are shuffled;
   tap (or press the key of) the next letter to put "JEI AN" back together.
   It blocks nothing: the page reads normally whether or not anyone plays. */
(() => {
  "use strict";
  const root = document.getElementById("game"); if (!root) return;
  const NAME = (root.dataset.name || "JEI AN").toUpperCase();
  const TARGET = NAME.replace(/ /g, "");
  const slotsEl = root.querySelector(".game__slots"), lettersEl = root.querySelector(".game__letters");
  const msg = root.querySelector(".game__msg"), reset = root.querySelector(".game__reset");
  let slots = [], pos = 0;

  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a.join("") === TARGET ? shuffle(a) : a; };

  function build() {
    pos = 0; msg.textContent = ""; msg.classList.remove("ok");
    slotsEl.innerHTML = ""; slots = [];
    [...NAME].forEach(c => { const s = document.createElement("span");
      s.className = "game__slot" + (c === " " ? " gap" : ""); slotsEl.appendChild(s); if (c !== " ") slots.push(s); });
    lettersEl.innerHTML = "";
    shuffle([...TARGET]).forEach(c => { const b = document.createElement("button");
      b.type = "button"; b.textContent = c; b.setAttribute("aria-label", "Letter " + c);
      b.addEventListener("click", () => pick(b)); lettersEl.appendChild(b); });
  }

  function pick(b) {
    if (b.textContent !== TARGET[pos]) { msg.textContent = "Not that one yet. Next is " + TARGET[pos] + "."; return; }
    slots[pos].textContent = b.textContent; b.remove(); pos++;
    msg.textContent = "";
    if (pos === TARGET.length) { msg.textContent = "Nice to meet you. I'm Jei An."; msg.classList.add("ok"); reset.focus(); }
    else { const first = lettersEl.querySelector("button"); first && document.activeElement === document.body && first.focus(); }
  }

  root.addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    const b = [...lettersEl.querySelectorAll("button")].find(x => x.textContent === e.key.toUpperCase());
    if (b) { e.preventDefault(); pick(b); }
  });
  reset.addEventListener("click", build);
  build();
})();
