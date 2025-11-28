const config = {
  type: Phaser.AUTO,
  width: 400,
  height: 600,
  backgroundColor: '#ffffff',
  parent: 'game-container',
  scene: { preload, create, update }
};

const game = new Phaser.Game(config);

// Simulated vocab.txt content (numeric meanings for testing)
const rawText = `
9x1:9
9x2:18
9x3:27
9x4:36
9x5:45
9x6:54
9x7:63
9x8:72
9x9:81
9x10:90
8x1:8
8x2:16
8x3:24
8x4:32
8x5:40
8x6:48
8x7:56
8x8:64
8x9:72
8x10:80
`;

let vocabList = rawText.trim().split('\n').map(line => {
  const [word, meaning] = line.split(':');
  return { word: word.trim(), meaning: meaning.trim() };
});

// Shuffle helper
function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

let currentBrick = null;
let currentVocab = null;
let wordIndex = 0;
let stack = [];
let stackHeight = 0;
let score = 0;
let missedWords = [];
let gameOver = false;
let sceneRef = null;
let userInput = '';
let inputDisplay;
let fallSpeed = 1; // initial speed

function preload() {}

function create() {
  sceneRef = this;

  // Reset game state
  currentBrick = null;
  currentVocab = null;
  wordIndex = 0;
  stack = [];
  stackHeight = 0;
  score = 0;
  missedWords = [];
  gameOver = false;
  userInput = '';
  fallSpeed = 1; // reset speed

  // Shuffle vocab list at start
  vocabList = shuffle(vocabList);

  document.getElementById('missed-words').style.display = 'none';
  document.getElementById('missed-list').innerHTML = '';
  updateScore();

  document.getElementById('restart-btn').onclick = () => {
    sceneRef.scene.restart();
  };

  // Display user input inside Phaser canvas
  inputDisplay = sceneRef.add.text(200, 550, '', {
    fontSize: '24px',
    color: '#000'
  }).setOrigin(0.5);

  spawnWord();
}

function spawnWord() {
  const vocab = vocabList[wordIndex % vocabList.length];
  const brickWidth = 140;
  const brickHeight = 80;
  const randomX = Phaser.Math.Between(brickWidth / 2, config.width - brickWidth / 2);

  const brick = sceneRef.add.rectangle(0, 0, brickWidth, brickHeight, 0x87ceeb);
  const label = sceneRef.add.text(0, 0, vocab.word, {
    fontSize: '36px',
    color: '#000',
    padding: { top: 10, bottom: 10 }
  }).setOrigin(0.5);

  currentBrick = sceneRef.add.container(randomX, brickHeight / 2 + 5, [brick, label]);
  currentVocab = vocab;
}

function update() {
  if (currentBrick && !gameOver) {
    currentBrick.y += fallSpeed; // use dynamic speed
    if (currentBrick.y > 500) {
      handleAnswer(false);
    }
  }
}

function handleAnswer(isCorrect) {
  if (!currentBrick) return;

  if (isCorrect) {
    currentBrick.destroy();
    score++;
    updateScore();
  } else {
    missedWords.push(`${currentVocab.word} : ${currentVocab.meaning}`);
    currentBrick.y = 600 - 80 - stackHeight;
    stack.push(currentBrick);
    stackHeight += 80;

    if (stackHeight >= 600) {
      sceneRef.add.text(100, 300, 'Game Over', { fontSize: '32px', color: '#ff0000' });
      gameOver = true;
      showMissedWords();

      // Prompt for name and save score
      const playerName = prompt("Enter your name for the leaderboard:");
      if (playerName) {
        saveScore(playerName, score);
      }
    }
  }

  currentBrick = null;
  wordIndex++;

  // Increase speed by 15% after every 5 questions
  if (wordIndex % 5 === 0) {
    fallSpeed *= 1.15;
  }

  spawnWord();
}

function updateScore() {
  document.getElementById('score-display').textContent = `Score: ${score}`;
}

function showMissedWords() {
  const list = document.getElementById('missed-list');
  list.innerHTML = '';
  missedWords.forEach(item => {
    const li = document.createElement('li');
    li.textContent = item;
    list.appendChild(li);
  });
  document.getElementById('missed-words').style.display = 'block';
}

// ------------------ NUMBER PAD HANDLERS ------------------

function handleNumberPadInput(value) {
  if (value === 'Clear') {
    userInput = '';
  } else if (value === 'Enter') {
    checkAnswer(userInput);
    userInput = '';
  } else {
    userInput += value.toString();
  }
  updateUserInputDisplay();
}

function updateUserInputDisplay() {
  if (inputDisplay) inputDisplay.setText(userInput);
}

function checkAnswer(answer) {
  if (!currentVocab) return;
  if (answer === currentVocab.meaning) {
    handleAnswer(true);
  } else {
    handleAnswer(false);
  }
}

// ------------------ LEADERBOARD ------------------

function saveScore(name, score) {
  let scores = JSON.parse(localStorage.getItem('leaderboard')) || [];
  scores.push({ name, score });
  scores.sort((a, b) => b.score - a.score);
  scores = scores.slice(0, 10);
  localStorage.setItem('leaderboard', JSON.stringify(scores));
  showLeaderboard();
}

function showLeaderboard() {
  const list = document.getElementById('leaderboard-list');
  list.innerHTML = '';
  let scores = JSON.parse(localStorage.getItem('leaderboard')) || [];
  scores.forEach(entry => {
    const li = document.createElement('li');
    li.textContent = `${entry.name}: ${entry.score}`;
    list.appendChild(li);
  });
}
