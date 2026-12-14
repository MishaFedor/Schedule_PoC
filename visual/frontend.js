const loadingEl = document.getElementById("loading");
const loginScreen = document.getElementById("login-screen");
const scheduleScreen = document.getElementById("schedule-screen");
const nameEl = document.getElementById("student-name");
const container = document.getElementById("schedule-container");

function show(el) {
  loadingEl.classList.add("hidden");
  loginScreen.classList.add("hidden");
  scheduleScreen.classList.add("hidden");
  el.classList.remove("hidden");
}

async function init() {
  try {
    const res = await fetch("/api/my_schedule");

    if (res.status === 401) {
      show(loginScreen);
      return;
    }

    if (res.status === 404) {
      show(loginScreen);
      alert("Расписание не найдено");
      return;
    }

    if (!res.ok) throw new Error("HTTP " + res.status);

    const data = await res.json();
    renderSchedule(data);
    show(scheduleScreen);
  } catch (err) {
    show(loginScreen);
    alert("Ошибка загрузки: " + err.message);
  }
}

function renderSchedule(data) {
  nameEl.textContent = data.name || "Студент";
  container.innerHTML = "";

  const byDay = new Map();
  for (const lesson of data.lessons) {
    if (!byDay.has(lesson.day)) byDay.set(lesson.day, []);
    byDay.get(lesson.day).push(lesson);
  }

  for (const [day, lessons] of byDay) {
    const dayEl = document.createElement("div");
    dayEl.className = "day";

    const title = document.createElement("h2");
    title.textContent = day;
    dayEl.appendChild(title);

    lessons.sort((a, b) => a.time.localeCompare(b.time));

    for (const lesson of lessons) {
      const row = document.createElement("div");
      row.className = "lesson";

      const time = document.createElement("span");
      time.className = "time";
      time.textContent = lesson.time;

      const num = document.createElement("span");
      num.className = "num";
      num.textContent = "№" + lesson.number;

      const subject = document.createElement("span");
      subject.className = "subject";
      subject.textContent = lesson.discipline;
      if (lesson.type) {
        const type = document.createElement("span");
        type.className = "meta";
        type.textContent = " · " + lesson.type;
        subject.appendChild(type);
      }
      if (lesson.professor) {
        const prof = document.createElement("div");
        prof.className = "meta";
        prof.textContent = lesson.professor;
        subject.appendChild(prof);
      }

      const room = document.createElement("span");
      room.className = "room";
      room.textContent = lesson.room ? "ауд. " + lesson.room : "";

      row.append(time, num, subject, room);
      dayEl.appendChild(row);
    }

    container.appendChild(dayEl);
  }
}

init();