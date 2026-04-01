
const express = require("express");
const http = require("http");
const socketIO = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = socketIO(server);

app.use(express.static("public"));
app.use("/moderator", express.static(path.join(__dirname, "moderator")));

const gameState = {
  players: {}, // socket.id -> { tableName }
  scores: {}, // tableName -> points
  currentRound: null,
};

function emitScoreboard() {
  io.emit("score:update", gameState.scores);
}

function finishCurrentRound() {
  const round = gameState.currentRound;
  if (!round || round.ended) return;

  round.ended = true;

  if (round.interval) {
    clearInterval(round.interval);
    round.interval = null;
  }

  const correctAnswers = round.answers
    .filter((a) => a.selectedOption === round.correctOption)
    .sort((a, b) => a.answeredAt - b.answeredAt);

  let winner = null;

  if (correctAnswers.length > 0) {
    winner = correctAnswers[0];
    gameState.scores[winner.tableName] =
      (gameState.scores[winner.tableName] || 0) + round.points;
  }

  io.emit("round:end", {
    roundId: round.id,
    winner,
    correctOption: round.correctOption,
    allAnswers: round.answers,
    scores: gameState.scores,
  });

  emitScoreboard();
}

io.on("connection", (socket) => {
  console.log("A user connected:", socket.id);

  // =========================
  // OLD EVENTS - kept intact
  // =========================
  socket.on("login", (data) => {
    io.emit("login", data);
  });

  socket.on("changeScreen", (screen) => {
    io.emit("changeScreen", screen);
  });

  socket.on("changeScreen2", (screen2) => {
    io.emit("changeScreen2", screen2);
  });

  socket.on("changeScreen3", (screen3) => {
    io.emit("changeScreen3", screen3);
  });

  socket.on("changeScreen4", (screen4) => {
    io.emit("changeScreen4", screen4);
  });

  socket.on("changeScreen5", (screen5) => {
    io.emit("changeScreen5", screen5);
  });

  // =========================
  // NEW ROUND 2 EVENTS
  // =========================

  socket.on("player:join", ({ tableName }) => {
    if (!tableName) return;

    gameState.players[socket.id] = { tableName };

    if (!(tableName in gameState.scores)) {
      gameState.scores[tableName] = 0;
    }

    socket.emit("score:update", gameState.scores);

    if (gameState.currentRound && !gameState.currentRound.ended) {
      socket.emit("round:start", {
        roundId: gameState.currentRound.id,
        question: gameState.currentRound.question,
        options: gameState.currentRound.options,
        deadline: gameState.currentRound.deadline,
        duration: gameState.currentRound.duration,
      });
    }
  });

  socket.on("round:start", ({ roundId, question, options, correctOption, duration = 15, points = 10 }) => {
    if (!roundId || !question || !options || !correctOption) return;

    if (gameState.currentRound && gameState.currentRound.interval) {
      clearInterval(gameState.currentRound.interval);
    }

    const startedAt = Date.now();
    const deadline = startedAt + duration * 1000;

    gameState.currentRound = {
      id: roundId,
      question,
      options, // [{ key: 'A', label: 'Option text' }, ...]
      correctOption, // 'A' | 'B' | 'C' | 'D'
      duration,
      deadline,
      points,
      answers: [],
      answeredTables: new Set(),
      ended: false,
      interval: null,
    };

    io.emit("round:start", {
      roundId,
      question,
      options,
      deadline,
      duration,
    });

    gameState.currentRound.interval = setInterval(() => {
      if (!gameState.currentRound || gameState.currentRound.ended) return;

      const msLeft = gameState.currentRound.deadline - Date.now();
      const remaining = Math.max(0, Math.ceil(msLeft / 1000));

      io.emit("round:tick", {
        roundId: gameState.currentRound.id,
        remaining,
      });

      if (remaining <= 0) {
        finishCurrentRound();
      }
    }, 250);
  });

  socket.on("round:answer", ({ roundId, selectedOption }) => {
    const round = gameState.currentRound;
    const player = gameState.players[socket.id];

    if (!round || round.ended) return;
    if (!player) return;
    if (round.id !== roundId) return;
    if (!selectedOption) return;
    if (Date.now() > round.deadline) return;
    if (round.answeredTables.has(player.tableName)) return;

    const answer = {
      socketId: socket.id,
      tableName: player.tableName,
      selectedOption,
      isCorrect: selectedOption === round.correctOption,
      answeredAt: Date.now(),
    };

    round.answers.push(answer);
    round.answeredTables.add(player.tableName);

    const firstFive = round.answers
      .slice()
      .sort((a, b) => a.answeredAt - b.answeredAt)
      .slice(0, 5)
      .map((a) => ({
        tableName: a.tableName,
        selectedOption: a.selectedOption,
        text: `${a.tableName} (${a.selectedOption})`,
        isCorrect: a.isCorrect,
      }));

    io.emit("round:answers:update", {
      roundId: round.id,
      firstFive,
      totalAnswers: round.answers.length,
    });
  });

  socket.on("round:force-end", () => {
    finishCurrentRound();
  });

  socket.on("disconnect", () => {
    delete gameState.players[socket.id];
    console.log("User disconnected:", socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server is running on port ${PORT}`);
});



// const express = require("express");
// const http = require("http");
// const socketIO = require("socket.io");
// const path = require("path");

// const app = express();
// const server = http.createServer(app);
// const io = socketIO(server);

// app.use(express.static("public"));
// app.use("/moderator", express.static(path.join(__dirname, "moderator")));

// const gameState = {
//   currentQuestionIndex: null,
//   question: null,
//   timerActive: false,
//   duration: 15,
//   answers: [],
//   answerMap: {},
//   scores: {},
// };

// function buildModeratorAnswers() {
//   return gameState.answers.slice(0, 10).map((entry) => ({
//     username: entry.username,
//     optionIndex: entry.optionIndex,
//     optionText: entry.optionText,
//     optionLetter: String.fromCharCode(65 + entry.optionIndex),
//     displayText: `${entry.username} (${String.fromCharCode(65 + entry.optionIndex)})`,
//     answeredAt: entry.answeredAt,
//   }));
// }

// function getWinner() {
//   if (!gameState.question) return null;

//   const correctIndex = gameState.question.options.findIndex(
//     (option) => option === gameState.question.answer
//   );

//   if (correctIndex === -1) return null;

//   const correctAnswers = gameState.answers.filter(
//     (entry) => entry.optionIndex === correctIndex
//   );

//   if (!correctAnswers.length) return null;

//   correctAnswers.sort((a, b) => a.answeredAt - b.answeredAt);
//   return correctAnswers[0];
// }

// io.on("connection", (socket) => {
//   console.log("A user connected");

//   socket.emit("gameState", {
//     currentQuestionIndex: gameState.currentQuestionIndex,
//     question: gameState.question,
//     timerActive: gameState.timerActive,
//     duration: gameState.duration,
//     answers: buildModeratorAnswers(),
//     scores: gameState.scores,
//   });

//   socket.on("login", (data) => {
//     io.emit("login", data);
//   });

//   socket.on("registerTable", ({ username }) => {
//     socket.data.username = username;
//   });

//   socket.on("moderatorStartQuestion", ({ questionIndex, question, duration }) => {
//     gameState.currentQuestionIndex = questionIndex;
//     gameState.question = question;
//     gameState.duration = duration || 15;
//     gameState.timerActive = true;
//     gameState.answers = [];
//     gameState.answerMap = {};

//     io.emit("questionStarted", {
//       questionIndex: gameState.currentQuestionIndex,
//       question: gameState.question,
//       duration: gameState.duration,
//     });
//   });

//   socket.on("submitAnswer", ({ username, questionIndex, optionIndex, optionText }) => {
//     const tableName = username || socket.data.username;

//     if (!tableName) return;
//     if (!gameState.timerActive) return;
//     if (questionIndex !== gameState.currentQuestionIndex) return;
//     if (gameState.answerMap[tableName]) return;

//     const answerEntry = {
//       username: tableName,
//       questionIndex,
//       optionIndex,
//       optionText,
//       answeredAt: Date.now(),
//     };

//     gameState.answerMap[tableName] = answerEntry;
//     gameState.answers.push(answerEntry);
//     gameState.answers.sort((a, b) => a.answeredAt - b.answeredAt);

//     io.emit("answersUpdated", buildModeratorAnswers());
//   });

//   socket.on("moderatorEndQuestion", () => {
//     if (!gameState.question) return;

//     gameState.timerActive = false;

//     const correctIndex = gameState.question.options.findIndex(
//       (option) => option === gameState.question.answer
//     );

//     const winner = getWinner();

//     if (winner) {
//       gameState.scores[winner.username] =
//         (gameState.scores[winner.username] || 0) + 10;
//     }

//     io.emit("questionEnded", {
//       questionIndex: gameState.currentQuestionIndex,
//       correctAnswer: gameState.question.answer,
//       correctIndex,
//       winner: winner
//         ? {
//             username: winner.username,
//             optionIndex: winner.optionIndex,
//             optionText: winner.optionText,
//             points: 10,
//           }
//         : null,
//       answers: buildModeratorAnswers(),
//       scores: gameState.scores,
//     });
//   });

//   socket.on("resetQuestionAnswers", () => {
//     gameState.answers = [];
//     gameState.answerMap = {};
//     gameState.timerActive = false;
//     io.emit("answersUpdated", []);
//   });

//   socket.on("changeScreen", (screen) => io.emit("changeScreen", screen));
//   socket.on("changeScreen2", (screen2) => io.emit("changeScreen2", screen2));
//   socket.on("changeScreen3", (screen3) => io.emit("changeScreen3", screen3));
//   socket.on("changeScreen4", (screen4) => io.emit("changeScreen4", screen4));
//   socket.on("changeScreen5", (screen5) => io.emit("changeScreen5", screen5));

//   socket.on("disconnect", () => {
//     console.log("User disconnected");
//   });
// });

// const PORT = process.env.PORT || 3000;

// server.listen(PORT, "0.0.0.0", () => {
//   console.log(`Server is running on port ${PORT}`);
// });