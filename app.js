const ranks = [
  { label: "A", value: 14 },
  { label: "K", value: 13 },
  { label: "Q", value: 12 },
  { label: "J", value: 11 },
  { label: "T", value: 10 },
  { label: "9", value: 9 },
  { label: "8", value: 8 },
  { label: "7", value: 7 },
  { label: "6", value: 6 },
  { label: "5", value: 5 },
  { label: "4", value: 4 },
  { label: "3", value: 3 },
  { label: "2", value: 2 },
];

const suits = [
  { label: "♠", value: "s", color: "black" },
  { label: "♥", value: "h", color: "red" },
  { label: "♦", value: "d", color: "red" },
  { label: "♣", value: "c", color: "black" },
];

const categoryNames = ["高牌", "一对", "两对", "三条", "顺子", "同花", "葫芦", "四条", "同花顺"];

const deck = suits.flatMap((suit) =>
  ranks.map((rank) => ({
    id: `${rank.label}${suit.value}`,
    rank: rank.value,
    rankLabel: rank.label,
    suit: suit.value,
    suitLabel: suit.label,
    color: suit.color,
  })),
);

const state = {
  activeTarget: "hero",
  hero: [],
  board: [],
  runToken: 0,
};

const elements = {
  deck: document.querySelector("#deck"),
  heroCards: document.querySelector("#hero-cards"),
  boardCards: document.querySelector("#board-cards"),
  currentHand: document.querySelector("#current-hand"),
  knownCount: document.querySelector("#known-count"),
  selectionHint: document.querySelector("#selection-hint"),
  playerCount: document.querySelector("#player-count"),
  simulationCount: document.querySelector("#simulation-count"),
  simulationLabel: document.querySelector("#simulation-label"),
  calculate: document.querySelector("#calculate"),
  randomHand: document.querySelector("#random-hand"),
  randomBoard: document.querySelector("#random-board"),
  clear: document.querySelector("#clear"),
  winRate: document.querySelector("#win-rate"),
  tieRate: document.querySelector("#tie-rate"),
  lossRate: document.querySelector("#loss-rate"),
  record: document.querySelector("#record"),
  opponentCount: document.querySelector("#opponent-count"),
  boardCount: document.querySelector("#board-count"),
  status: document.querySelector("#status"),
  distribution: document.querySelector("#hand-distribution"),
};

function formatCard(card) {
  return `${card.rankLabel}${card.suitLabel}`;
}

function formatPercent(value) {
  return `${(value * 100).toFixed(2)}%`;
}

function formatNumber(value) {
  return new Intl.NumberFormat("zh-CN").format(value);
}

function getCard(id) {
  return deck.find((card) => card.id === id);
}

function selectedOwner(id) {
  if (state.hero.includes(id)) return "hero";
  if (state.board.includes(id)) return "board";
  return null;
}

function setActiveTarget(target) {
  state.activeTarget = target;
  document.querySelectorAll(".segment").forEach((button) => {
    button.classList.toggle("active", button.dataset.target === target);
  });
  render();
}

function selectCard(id) {
  const owner = selectedOwner(id);

  if (owner) {
    state[owner] = state[owner].filter((cardId) => cardId !== id);
    render();
    resetResults("已移除一张牌，请重新计算");
    return;
  }

  const target = state.activeTarget;
  const limit = target === "hero" ? 2 : 5;

  if (state[target].length >= limit) {
    elements.status.textContent = target === "hero" ? "手牌最多选择 2 张" : "公共牌最多选择 5 张";
    return;
  }

  state[target].push(id);

  if (target === "hero" && state.hero.length === 2) {
    setActiveTarget("board");
  } else {
    render();
  }

  resetResults("牌面已更新，请重新计算");
}

function renderDeck() {
  elements.deck.innerHTML = "";

  deck.forEach((card) => {
    const owner = selectedOwner(card.id);
    const button = document.createElement("button");
    button.type = "button";
    button.className = `card-button ${card.color}`;
    button.textContent = formatCard(card);
    button.dataset.cardId = card.id;

    if (owner === "hero") button.classList.add("selected-hero");
    if (owner === "board") button.classList.add("selected-board");
    if (owner && owner !== state.activeTarget) button.classList.add("locked");

    button.addEventListener("click", () => selectCard(card.id));
    elements.deck.appendChild(button);
  });
}

function renderSelectedCards(container, cards, placeholder) {
  container.innerHTML = "";

  if (!cards.length) {
    container.textContent = placeholder;
    container.classList.add("muted");
    return;
  }

  container.classList.remove("muted");
  cards.map(getCard).forEach((card) => {
    const badge = document.createElement("span");
    badge.className = `mini-card ${card.color}`;
    badge.textContent = formatCard(card);
    badge.style.color = card.color === "red" ? "#c9182b" : "#151515";
    container.appendChild(badge);
  });
}

function render() {
  renderDeck();
  renderSelectedCards(elements.heroCards, state.hero, "请选择 2 张");
  renderSelectedCards(elements.boardCards, state.board, "可选 0-5 张");

  const knownCount = state.hero.length + state.board.length;
  elements.knownCount.textContent = `已知 ${knownCount} 张`;
  elements.opponentCount.textContent = String(Number(elements.playerCount.value) - 1);
  elements.boardCount.textContent = `${state.board.length} / 5`;
  elements.selectionHint.textContent = getSelectionHint();
  elements.currentHand.textContent = getCurrentHandName();
}

function getSelectionHint() {
  if (state.activeTarget === "hero") {
    return state.hero.length < 2 ? `继续选择我的手牌，还差 ${2 - state.hero.length} 张。` : "手牌已选满，可以切到公共牌。";
  }

  return state.board.length < 5 ? `正在选择公共牌，还可以选择 ${5 - state.board.length} 张。` : "公共牌已选满，可以计算或移除牌面。";
}

function getCurrentHandName() {
  const knownCards = [...state.hero, ...state.board].map(getCard);
  if (state.hero.length !== 2 || knownCards.length < 5) return "--";
  return categoryNames[evaluateHand(knownCards).category];
}

function resetResults(message) {
  state.runToken += 1;
  elements.winRate.textContent = "--";
  elements.tieRate.textContent = "--";
  elements.lossRate.textContent = "--";
  elements.record.textContent = "--";
  elements.status.textContent = message;
  elements.distribution.innerHTML = '<p class="empty-state">计算后会显示你最终成牌的概率分布。</p>';
}

function encodeScore(category, kickers) {
  let score = category;
  for (let index = 0; index < 5; index += 1) {
    score = score * 15 + (kickers[index] || 0);
  }
  return score;
}

function getStraightHigh(rankValues) {
  const values = new Set(rankValues);
  if (values.has(14)) values.add(1);

  for (let high = 14; high >= 5; high -= 1) {
    let complete = true;
    for (let rank = high; rank > high - 5; rank -= 1) {
      if (!values.has(rank)) {
        complete = false;
        break;
      }
    }
    if (complete) return high;
  }

  return 0;
}

function topRanks(rankValues, count = 5) {
  return [...new Set(rankValues)].sort((a, b) => b - a).slice(0, count);
}

function evaluateHand(cards) {
  const rankValues = cards.map((card) => card.rank);
  const counts = new Map();
  const suitGroups = new Map();

  cards.forEach((card) => {
    counts.set(card.rank, (counts.get(card.rank) || 0) + 1);
    if (!suitGroups.has(card.suit)) suitGroups.set(card.suit, []);
    suitGroups.get(card.suit).push(card.rank);
  });

  const flushRanks = [...suitGroups.values()].find((group) => group.length >= 5);
  if (flushRanks) {
    const straightFlushHigh = getStraightHigh(flushRanks);
    if (straightFlushHigh) {
      return { category: 8, score: encodeScore(8, [straightFlushHigh]) };
    }
  }

  const byCountThenRank = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const quads = byCountThenRank.find(([, count]) => count === 4);
  if (quads) {
    const kicker = topRanks(rankValues.filter((rank) => rank !== quads[0]), 1);
    return { category: 7, score: encodeScore(7, [quads[0], ...kicker]) };
  }

  const trips = byCountThenRank.filter(([, count]) => count >= 3).map(([rank]) => rank);
  const pairs = byCountThenRank.filter(([, count]) => count >= 2).map(([rank]) => rank);
  if (trips.length && pairs.filter((rank) => rank !== trips[0]).length) {
    const pairRank = pairs.filter((rank) => rank !== trips[0])[0];
    return { category: 6, score: encodeScore(6, [trips[0], pairRank]) };
  }

  if (flushRanks) {
    return { category: 5, score: encodeScore(5, topRanks(flushRanks, 5)) };
  }

  const straightHigh = getStraightHigh(rankValues);
  if (straightHigh) {
    return { category: 4, score: encodeScore(4, [straightHigh]) };
  }

  if (trips.length) {
    const kickers = topRanks(rankValues.filter((rank) => rank !== trips[0]), 2);
    return { category: 3, score: encodeScore(3, [trips[0], ...kickers]) };
  }

  const realPairs = byCountThenRank.filter(([, count]) => count >= 2).map(([rank]) => rank);
  if (realPairs.length >= 2) {
    const [firstPair, secondPair] = realPairs;
    const kicker = topRanks(rankValues.filter((rank) => rank !== firstPair && rank !== secondPair), 1);
    return { category: 2, score: encodeScore(2, [firstPair, secondPair, ...kicker]) };
  }

  if (realPairs.length === 1) {
    const pairRank = realPairs[0];
    const kickers = topRanks(rankValues.filter((rank) => rank !== pairRank), 3);
    return { category: 1, score: encodeScore(1, [pairRank, ...kickers]) };
  }

  return { category: 0, score: encodeScore(0, topRanks(rankValues, 5)) };
}

function getAvailableDeck() {
  const blocked = new Set([...state.hero, ...state.board]);
  return deck.filter((card) => !blocked.has(card.id));
}

function drawCards(sourceDeck, count) {
  const cards = sourceDeck.slice();
  for (let index = 0; index < count; index += 1) {
    const swapIndex = index + Math.floor(Math.random() * (cards.length - index));
    [cards[index], cards[swapIndex]] = [cards[swapIndex], cards[index]];
  }
  return cards.slice(0, count);
}

function runSingleSimulation(availableDeck, heroCards, boardCards, opponentTotal) {
  const missingBoardCount = 5 - boardCards.length;
  const neededCards = missingBoardCount + opponentTotal * 2;
  const drawnCards = drawCards(availableDeck, neededCards);
  const finalBoard = [...boardCards, ...drawnCards.slice(0, missingBoardCount)];
  const heroScore = evaluateHand([...heroCards, ...finalBoard]);

  let bestOpponentScore = -1;
  let offset = missingBoardCount;

  for (let index = 0; index < opponentTotal; index += 1) {
    const opponentCards = drawnCards.slice(offset, offset + 2);
    offset += 2;
    const opponentScore = evaluateHand([...opponentCards, ...finalBoard]).score;
    if (opponentScore > bestOpponentScore) bestOpponentScore = opponentScore;
  }

  if (heroScore.score > bestOpponentScore) return { result: "win", category: heroScore.category };
  if (heroScore.score === bestOpponentScore) return { result: "tie", category: heroScore.category };
  return { result: "loss", category: heroScore.category };
}

async function calculateOdds() {
  if (state.hero.length !== 2) {
    elements.status.textContent = "请先选择 2 张手牌";
    return;
  }

  if (![0, 3, 4, 5].includes(state.board.length)) {
    elements.status.textContent = "公共牌数量不规范：德扑公共牌只能是 0、3、4 或 5 张";
    return;
  }

  const runToken = state.runToken + 1;
  state.runToken = runToken;

  const simulations = Number(elements.simulationCount.value);
  const players = Number(elements.playerCount.value);
  const opponentTotal = players - 1;
  const availableDeck = getAvailableDeck();
  const heroCards = state.hero.map(getCard);
  const boardCards = state.board.map(getCard);
  const counts = { win: 0, tie: 0, loss: 0 };
  const categoryCounts = Array(categoryNames.length).fill(0);
  const batchSize = 1000;

  elements.calculate.disabled = true;
  elements.calculate.textContent = "计算中...";
  elements.status.textContent = `正在模拟 ${formatNumber(simulations)} 局`;

  try {
    for (let index = 0; index < simulations; index += 1) {
      if (state.runToken !== runToken) return;

      const simulation = runSingleSimulation(availableDeck, heroCards, boardCards, opponentTotal);
      counts[simulation.result] += 1;
      categoryCounts[simulation.category] += 1;

      if ((index + 1) % batchSize === 0) {
        elements.status.textContent = `已完成 ${formatNumber(index + 1)} / ${formatNumber(simulations)} 局`;
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
    }

    if (state.runToken !== runToken) return;
    renderResults(counts, categoryCounts, simulations);
  } finally {
    elements.calculate.disabled = false;
    elements.calculate.textContent = "计算胜率";
  }
}

function renderResults(counts, categoryCounts, simulations) {
  elements.winRate.textContent = formatPercent(counts.win / simulations);
  elements.tieRate.textContent = formatPercent(counts.tie / simulations);
  elements.lossRate.textContent = formatPercent(counts.loss / simulations);
  elements.record.textContent = `${formatNumber(counts.win)} / ${formatNumber(counts.tie)} / ${formatNumber(counts.loss)}`;
  elements.status.textContent = `完成 ${formatNumber(simulations)} 局模拟`;

  elements.distribution.innerHTML = "";
  categoryCounts
    .map((count, category) => ({ category, count, rate: count / simulations }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.category - a.category)
    .forEach((item) => {
      const row = document.createElement("div");
      row.className = "distribution-row";
      row.innerHTML = `
        <span>${categoryNames[item.category]}</span>
        <div class="bar-track"><div class="bar-fill" style="width: ${item.rate * 100}%"></div></div>
        <strong>${formatPercent(item.rate)}</strong>
      `;
      elements.distribution.appendChild(row);
    });
}

function clearAll() {
  state.hero = [];
  state.board = [];
  setActiveTarget("hero");
  resetResults("等待输入手牌");
}

function chooseRandomHeroHand() {
  const [first, second] = drawCards(deck, 2);
  state.hero = [first.id, second.id];
  state.board = [];
  setActiveTarget("board");
  resetResults("已随机生成手牌，可以补充公共牌后计算");
}

function dealRandomBoardCards() {
  const nextBoardSize = { 0: 3, 3: 4, 4: 5 }[state.board.length];

  if (!nextBoardSize) {
    elements.status.textContent = state.board.length === 5 ? "公共牌已经发满 5 张" : "公共牌数量不规范，请清空或补成 0、3、4、5 张";
    return;
  }

  const blocked = new Set([...state.hero, ...state.board]);
  const availableCards = deck.filter((card) => !blocked.has(card.id));
  const cardsToDeal = nextBoardSize - state.board.length;
  state.board.push(...drawCards(availableCards, cardsToDeal).map((card) => card.id));
  setActiveTarget("board");
  resetResults(`已随机发出公共牌到 ${nextBoardSize} 张`);
}

document.querySelectorAll(".segment").forEach((button) => {
  button.addEventListener("click", () => setActiveTarget(button.dataset.target));
});

elements.playerCount.addEventListener("change", () => {
  render();
  resetResults("人数已更新，请重新计算");
});

elements.simulationCount.addEventListener("input", () => {
  elements.simulationLabel.textContent = formatNumber(Number(elements.simulationCount.value));
});

elements.calculate.addEventListener("click", calculateOdds);
elements.randomHand.addEventListener("click", chooseRandomHeroHand);
elements.randomBoard.addEventListener("click", dealRandomBoardCards);
elements.clear.addEventListener("click", clearAll);

render();
