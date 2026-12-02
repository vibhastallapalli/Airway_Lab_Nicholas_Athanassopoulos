const byId = id => document.getElementById(id);
const initialState = () => ({
  stage:0, assessed:[], solved:[], selected:0, practised:[], done:[], mistakes:0,
  inner:true, dressing:true, ties:true, cuff:"inflated", attachment:"hme", ready:false,
  helper:false, cleared:false, round:0, progress:false
});
let state = initialState();
let feedback = "";
let tone = "";
let narration = false;
let demo = false;
let tray = {outer:true, insert:"inner"};

function message(copy, kind = "") {
  feedback = copy;
  tone = kind;
}

function complete(id) {
  if (!state.practised.includes(id)) state.practised.push(id);
}

function updateCompletion() {
  state.done = [
    state.assessed.length === assessment.length,
    state.solved.length === anatomy.length,
    state.practised.length === objectives.length && state.attachment === "hme" && state.cuff === "inflated",
    state.round === responseRounds.length && !state.progress
  ];
}

function navigate(index) {
  if (index === 3 && state.round === 0) state.progress = false;
  state.stage = index;
  message("");
}

function viewState() {
  if (state.stage === 1) return {...initialState(), stage:1, selected:state.selected, solved:state.solved};
  if (state.stage === 3) return {...initialState(), stage:3, inner:state.round < 2, attachment:state.round ? "emergency" : "hme", emergencyHme:state.round === 1};
  return state;
}

function choice(action, value, title, {sub = "", disabled = false, pressed, done = false} = {}) {
  return `<button type="button" class="choice${done ? " is-done" : ""}" data-action="${action}" data-val="${value}" ${disabled ? "disabled" : ""} ${pressed === undefined ? "" : `aria-pressed="${pressed}"`}><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</button>`;
}

function primary(action, text, disabled = false) {
  return `<button class="primary" type="button" data-action="${action}" ${disabled ? "disabled" : ""}>${text}</button>`;
}

function heading(title, text) {
  return `<h2 id="activity-heading" tabindex="-1">${title}</h2><p>${text}</p>
    <section class="demo-guide" id="demo-guide" tabindex="-1" aria-labelledby="demo-title" hidden>
      <h3 id="demo-title">Demo guide</h3><p id="demo-instruction"></p>
    </section>`;
}

function demoEquipment(id, explanation = "") {
  const [, name, apply, remove] = equipment.find(item => item[0] === id);
  const on = id in state ? state[id] : state.attachment === id;
  const label = on ? remove : apply;
  const button = label[0].toUpperCase() + label.slice(1);
  return {text:`Click “${button}” beside “${name}”. ${explanation}`.trim(), action:"tool", value:id};
}

function demoCareStep() {
  const missing = skill => !state.practised.includes(skill);
  if (!state.ready) return {text:"Click “Review care plan with preceptor” before changing equipment.", action:"plan"};
  if (!state.ties) return demoEquipment("ties", "Your helper keeps the tube steady until the new ties are secure.");
  if (!state.inner) return demoEquipment("inner", "Seat the prepared replacement liner.");
  if (!state.dressing) return demoEquipment("dressing", "Read the stoma findings before replacing the dressing.");
  if (["oxygen","neb","valve"].includes(state.attachment)) return demoEquipment(state.attachment, "Read the response in the feedback box.");
  if (missing("inner")) {
    if (state.attachment === "hme") return demoEquipment("hme", "This clears the connector for the inner cannula change.");
    return demoEquipment("inner", "The next step will be to insert the prepared liner.");
  }
  if (missing("dressing")) return demoEquipment("dressing", "Look at the findings for the exposed stoma.");
  if (missing("ties")) {
    if (!state.helper) return {text:"Click “Get a trained helper for ties” so someone can hold the tube during the change.", action:"helper"};
    if (state.attachment !== "hme") return demoEquipment("hme", "Restore baseline humidification before changing ties in this case.");
    return demoEquipment("ties", "Your helper holds the tube while the old ties are off.");
  }
  if (missing("oxygen") || missing("neb")) {
    if (state.attachment === "hme") return demoEquipment("hme", "This clears the connector for the planned treatment.");
    return demoEquipment(missing("oxygen") ? "oxygen" : "neb", "These are separate practice treatments.");
  }
  if (missing("valve")) {
    if (state.cuff === "inflated") return {text:"Click “Deflate cuff with preceptor and RT” to begin the supervised valve checks.", action:"cuff"};
    if (!state.cleared) return {text:"Click “Check speaking-valve readiness with RT and SLP” to confirm Alex can breathe out through the upper airway.", action:"clearance"};
    if (state.attachment === "hme") return demoEquipment("hme", "Clear the connector before applying the valve.");
    return demoEquipment("valve", "Watch Alex’s breathing and tolerance during the trial.");
  }
  if (state.cuff !== "inflated") return {text:"Click “Restore cuff to baseline with team” after the valve is off.", action:"cuff"};
  if (state.attachment !== "hme") return demoEquipment("hme", "This restores the baseline setup for this case.");
  return {text:"All six Care skills are complete. Click “Start the distress scenario” to continue.", action:"next"};
}

function demoStep() {
  switch (state.stage) {
    case 0: {
      const next = assessment.find(([id]) => !state.assessed.includes(id));
      if (next) return {text:`Click “${next[1]}” and read the feedback. Open all ${assessment.length} checks to continue.`, action:"assess", value:next[0]};
      return {text:"Every assessment check is open. Click “Continue to labeling”.", action:"next"};
    }
    case 1: {
      if (state.done[1]) return {text:"All seven parts are identified. Click “Continue to equipment”.", action:"next"};
      const id = points[state.selected].id;
      if (state.solved.includes(id)) return {text:"Click “Next unlabeled part” to select the next marker.", action:"unlabeled"};
      const [, part] = anatomy.find(item => item[0] === id);
      return {text:`Follow the line for marker ${state.selected + 1}, then click “${part}” in the list.`, action:"answer", value:id};
    }
    case 2: return demoCareStep();
    case 3: {
      if (state.progress) {
        const label = state.round < responseRounds.length ? "Next decision" : "Review outcome";
        return {text:`Read the feedback, then click “${label}”.`, action:"advance-response"};
      }
      if (state.done[3]) return {text:"Read how Alex responded, then click “Continue to debrief”.", action:"next"};
      const round = responseRounds[state.round];
      return {text:`Click “${round.choices[round.correct][0]}” and read why it fits this case.`, action:"respond", value:round.correct};
    }
    default:
      return {text:"This is the last page. Review your results and discuss the questions with your instructor. To start over, click “Reset” at the top and confirm “Reset case”.", action:"reset"};
  }
}

function renderDemo() {
  const headerReset = byId("reset");
  delete headerReset.dataset.demoTarget;
  const announcement = byId("demo-announcement");
  if (!demo) {
    announcement.textContent = "";
    return;
  }
  const {text,action,value} = demoStep();
  byId("demo-guide").hidden = false;
  byId("demo-instruction").textContent = text;
  if (announcement.textContent !== text) announcement.textContent = text;
  const valueSelector = value === undefined ? "" : `[data-val="${value}"]`;
  const target = action === "reset" ? headerReset : document.querySelector(`#activity [data-action="${action}"]${valueSelector}`);
  if (target) target.dataset.demoTarget = "true";
}

function renderAssessment() {
  const items = assessment.map(([id, title]) => {
    const checked = state.assessed.includes(id);
    return choice("assess", id, checked ? `✓ ${title}` : title, {pressed:checked});
  }).join("");
  return [
    heading("Assess Alex", "Alex is awake on a surgical unit with an established tracheostomy and is breathing spontaneously. Check the patient and the bedside setup before changing anything.") + `<div class="checks assessment-grid">${items}</div>`,
    primary("next", "Continue to labeling", !state.done[0])
  ];
}

function renderLabels() {
  const selected = points[state.selected].id;
  const locked = state.solved.includes(selected);
  const options = ["ties","pilot","stoma","inner","flange","cuff","outer"].map(id => {
    const [, title] = anatomy.find(part => part[0] === id);
    return choice("answer", id, title, {disabled:locked, done:locked && id === selected});
  }).join("");
  return [
    heading("Label the tracheostomy", "Select a numbered marker on the cutaway, then choose the name of the part it points to.") +
    '<a class="workbench-jump" href="#workbench">See the cutaway and markers</a>' +
    `<h3>Marker ${state.selected + 1} · ${state.solved.length} of ${points.length} identified</h3><div class="choice-list">${options}</div>`,
    state.done[1] ? primary("next","Continue to equipment") : locked ? primary("unlabeled","Next unlabeled part") : ""
  ];
}

function renderCare() {
  const targets = objectives.map(([id, text]) => `<li><span class="checkmark" aria-hidden="true">${state.practised.includes(id) ? "✓" : "○"}</span><span>${text}<span class="sr">${state.practised.includes(id) ? " completed" : " pending"}</span></span></li>`).join("");
  const plan = state.ready
    ? `<div class="choice-list">
        ${choice("helper","",state.helper ? "✓ Trained helper at bedside" : "Get a trained helper for ties",{pressed:state.helper})}
        ${choice("cuff","",state.cuff === "inflated" ? "Deflate cuff with preceptor and RT" : "Restore cuff to baseline with team",{pressed:state.cuff === "deflated"})}
        ${choice("clearance","",state.cleared ? "✓ Breathing out through upper airway confirmed" : "Check speaking-valve readiness with RT and SLP",{pressed:state.cleared})}
      </div>`
    : choice("plan","","Review care plan with preceptor");
  const tools = equipment.map(([id,title,apply,remove]) => {
    const on = id in state ? state[id] : state.attachment === id;
    const text = on ? remove : apply;
    const draggable = !on ? 'draggable="true"' : "";
    return `<div class="equipment${on ? " on" : ""}" data-tool="${id}" ${draggable}><strong>${title}${on ? '<span class="sr"> in place</span>' : ""}</strong><button class="secondary" type="button" data-action="tool" data-val="${id}" aria-label="${text} ${title.toLowerCase()}">${text[0].toUpperCase() + text.slice(1)}</button></div>`;
  }).join("");
  return [
    heading("Practise routine care", "Use the buttons or drag equipment onto the workbench. This case uses a detachable inner cannula and a removable HME.") +
    '<a class="workbench-jump" href="#workbench">See equipment on the patient</a>' +
    `<ul class="objective-list">${targets}</ul>${plan}<div class="group-title"><h3>Equipment</h3><small>${state.practised.length} / ${objectives.length} skills</small></div>
    <div class="equipment-list">${tools}</div>
    <button class="text-btn tray-link" type="button" data-action="tray">Open off-patient tube trainer</button>
    <p class="subtle">Finish by restoring the HME and the baseline cuff state with the team.</p>`,
    primary("next","Start the distress scenario",!state.done[2])
  ];
}

function renderResponse() {
  if (state.round === responseRounds.length && !state.progress) return [
    heading("Alex is improving", "After the team manages the obstruction, Alex’s respiratory rate is 21/min and SpO₂ is 95% on emergency oxygen. Keep monitoring and hand over the event using your unit’s process."),
    primary("next","Continue to debrief")
  ];
  const index = state.progress ? state.round - 1 : state.round;
  const round = responseRounds[index];
  const options = round.choices.map(([title], i) => choice("respond",i,title,{disabled:state.progress,done:state.progress && i === round.correct})).join("");
  return [
    heading("Respond to distress", round.prompt) +
    `<h3>Decision ${index + 1} of ${responseRounds.length}</h3><div class="choice-list">${options}</div>`,
    state.progress ? primary("advance-response",state.round < responseRounds.length ? "Next decision" : "Review outcome") : ""
  ];
}

function renderDebrief() {
  const finished = state.done.filter(Boolean).length;
  return [
    heading("Debrief", `${finished} of 4 practice stages complete. Review the decisions below, or revisit any stage from the learning path.`) +
    `<ul class="debrief">
      <li><strong>Assessment</strong> · ${state.assessed.length} of ${assessment.length} checks opened</li>
      <li><strong>Labeling</strong> · ${state.solved.length} of ${points.length} parts identified</li>
      <li><strong>Routine care</strong> · ${state.practised.length} of ${objectives.length} activities finished</li>
      <li><strong>Distress response</strong> · ${state.round} of ${responseRounds.length} decisions resolved</li>
      <li><strong>Labeling and response retries</strong> · ${state.mistakes}</li>
    </ul>
    <h3>Discuss with your instructor</h3>
    <ul class="debrief">
      <li><strong>Authority.</strong> What order or directive and student authority would you confirm before suction, cuff management, or giving a nebulized medication?</li>
      <li><strong>Context.</strong> Who needs to be at the bedside for a tie change or a speaking-valve trial? What supplies, unit policies and rescue resources are needed?</li>
      <li><strong>Competence.</strong> Which actions can you safely do with supervision? When would you stop and ask the preceptor or respiratory therapist for help?</li>
      <li><strong>People-centred care.</strong> How would you support Alex’s goal to speak? What communication option, mouth care and follow-up fit Alex’s preferences and care plan?</li>
      <li><strong>Chart and report.</strong> Record tube and cuff status, oxygen or humidification, the stoma and secretions, actions, patient response and escalation.</li>
    </ul>`,
    primary("sources","Open clinical references")
  ];
}

function render(focusHeading = false) {
  const active = document.activeElement;
  const focusQuery = active?.dataset.action ? `[data-action="${active.dataset.action}"][data-val="${active.dataset.val || ""}"]` : "";
  updateCompletion();
  const done = state.done.filter(Boolean).length;
  byId("progress").textContent = `${done} / 4 complete`;
  byId("progress-bar").style.width = `${done * 25}%`;
  byId("steps").innerHTML = lessons.map(([name, detail],i) => `<button type="button" class="step${state.done[i] ? " done" : ""}" data-action="stage" data-val="${i}" ${state.stage === i ? 'aria-current="step"' : ""}><span class="step-num" aria-hidden="true">${state.done[i] ? "✓" : i + 1}</span><span><strong>${name}${state.done[i] ? '<span class="sr"> completed</span>' : ""}</strong><small>${detail}</small></span></button>`).join("");
  const [content, footer] = [renderAssessment,renderLabels,renderCare,renderResponse,renderDebrief][state.stage]();
  byId("activity-content").innerHTML = content;
  byId("activity-footer").innerHTML = footer;
  renderDemo();
  const output = byId("feedback");
  output.dataset.tone = tone;
  if (output.textContent !== feedback) output.textContent = feedback;
  const emergency = state.stage === 3;
  const recovered = emergency && state.round >= 2;
  const vitals = emergency ? recovered ? ["95%","21","100"] : ["86%","32","122"] : ["96%","18","84"];
  const vitalNames = ["SpO₂","RR /min","HR bpm"];
  byId("vitals").innerHTML = vitals.map((v,i) => `<div class="vital${emergency && !recovered ? " alert" : ""}"><small>${vitalNames[i]}</small><strong>${v}</strong></div>`).join("");
  const figure = viewState();
  byId("patient-foot").textContent = emergency ? recovered ? "Improving on emergency oxygen" : state.round ? "Airway team responding" : "Urgent change in breathing" : figure.attachment === "oxygen" ? "Planned humidified oxygen demonstration" : figure.attachment === "neb" ? "Planned nebulizer demonstration" : "Established tracheostomy · Spontaneous breathing";
  byId("view-label").textContent = state.stage === 1 ? "Labeling close-up" : "3D cutaway";
  const devices = {hme:"HME attached",valve:"Speaking valve attached",oxygen:"Humidified oxygen on",neb:"Nebulizer in use",emergency:"Emergency oxygen on",none:"Connector clear"};
  byId("bench-status").innerHTML = [
    [devices[figure.attachment], figure.attachment === "none" ? "warn" : "accent"],
    ...(figure.emergencyHme ? [["HME still in place","warn"]] : []),
    [figure.cuff === "inflated" ? "Cuff inflated" : "Cuff fully deflated",""],
    [figure.inner ? "Inner cannula in" : "Inner cannula out",figure.inner ? "" : "warn"],
    [figure.ties ? "Ties secure" : "Tube held by helper",figure.ties ? "" : "warn"],
    [figure.dressing ? "Dressing on" : "Stoma exposed",figure.dressing ? "" : "warn"]
  ].map(([text,style]) => `<span class="state-chip ${style}">${text}</span>`).join("") +
    (state.stage === 1 || state.stage === 2 ? '<a class="workbench-jump" href="#activity">Back to the activity</a>' : "");
  hoveredPoint = -1;
  byId("markers").innerHTML = state.stage === 1 ? points.map((p,i) => {
    const known = state.solved.includes(p.id);
    const text = known ? `Marker ${i + 1}, ${anatomy.find(part => part[0] === p.id)[1]}` : `Marker ${i + 1}`;
    return `<button type="button" class="marker${known ? " solved" : ""}" data-action="marker" data-val="${i}" aria-label="${text}" aria-pressed="${i === state.selected}" style="left:${100*p.x/620}%;top:${100*p.y/500}%">${i + 1}</button>`;
  }).join("") : "";
  drawFigure(figure);
  if (focusHeading) byId("activity-heading").focus();
  else if (focusQuery) {
    const replacement = document.querySelector(focusQuery);
    if (replacement && !replacement.disabled) replacement.focus({preventScroll:true});
    else if (!active.isConnected) {
      const next = byId("activity-footer").querySelector("button:enabled") || byId("activity-heading");
      next.focus({preventScroll:true});
    }
  }
}

function changeTool(id, attachOnly) {
  const tool = equipment.find(item => item[0] === id);
  if (!tool) return;
  if (!state.ready) return message("Review the care plan with your preceptor before handling equipment.", "warn");
  const embedded = ["inner","dressing","ties"].includes(id);
  const on = embedded ? state[id] : state.attachment === id;
  if (attachOnly && on) return;
  if (!state.ties && id !== "ties") return message("Secure the new ties while your helper holds the tube before moving to another task.","warn");
  if (!state.inner && id !== "inner") return message("Insert the prepared replacement inner cannula before moving to another task.","warn");
  if (!state.dressing && id !== "dressing") return message("Replace the clean dressing before moving to another task.","warn");
  if (id === "ties") {
    if (!state.helper) return message("Get a trained helper to continuously stabilize the tube while you change the ties.","warn");
    if (state.attachment !== "hme") return message("Restore baseline humidification before practising the planned tie change.","warn");
    state.ties = !on;
    if (on) return message("Your helper holds the tube in position while you unfasten the old ties. Secure the new ties before your helper lets go.");
    complete(id);
    return message("New ties are secure. Confirm tube position and skin comfort with your helper.","good");
  }
  if (id === "dressing") {
    if (state.attachment !== "hme" && state.attachment !== "none") return message("Finish the current treatment or speaking-valve trial before removing the dressing.","warn");
    state.dressing = !on;
    if (on) return message("The stoma and surrounding skin are exposed for inspection. Alex has no new redness, swelling or bleeding. Keep the tube secure and apply the prepared clean dressing.");
    complete(id);
    return message("Dressing replaced. Recheck the skin, securement and comfort, then document your findings.","good");
  }
  if (id === "inner") {
    if (state.attachment !== "none") return message("Remove the connector device before changing the liner. Have a compatible clean replacement ready.","warn");
    state.inner = !on;
    if (on) return message("The old liner is out. Insert the prepared compatible liner promptly and confirm that it locks into place.");
    complete(id);
    return message("Clean inner cannula secured. Reassess airflow and restore the planned humidification or treatment.","good");
  }
  if (on) {
    state.attachment = "none";
    if (id !== "hme") complete(id);
    const removeMessages = {
      hme:"The HME is off. Proceed with the planned change and restore humidification when finished.",
      oxygen:"The demonstration is complete. The preceptor confirms the return to the room-air baseline. Restore humidification.",
      neb:"The ordered simulation treatment is finished. Reassess breathing and restore the planned humidification.",
      valve:"Alex tolerated the brief supervised trial and said, ‘I’d like to call my daughter.’ Restore baseline care with the team."
    };
    return message(removeMessages[id],id === "hme" ? "" : "good");
  }
  if (state.attachment !== "none") return message("Remove the current interface first. This case uses one connector device at a time.","warn");
  if (id === "valve" && state.cuff !== "deflated") return message("Blocked. An inflated cuff can prevent exhalation with a one-way valve. Work with your preceptor and respiratory therapist to confirm full deflation.","warn");
  if (id === "valve" && !state.cleared) return message("Blocked. Ask the team to verify that Alex can breathe out through the upper airway and is ready for a supervised trial.","warn");
  state.attachment = id;
  const applyMessages = {
    hme:"The heat-moisture exchanger is back in place for baseline humidification.",
    oxygen:"Humidified oxygen is on through the trach mask for the planned practice trial. Check the ordered target and reassess breathing and oxygen saturation.",
    neb:"The trach mask and nebulizer are in place for the ordered practice treatment. Monitor breathing and tolerance throughout.",
    valve:"The valve lets air in through the tube and redirects exhaled air through the upper airway. Monitor breathing, oxygenation and comfort. Remove immediately if distress occurs."
  };
  return message(applyMessages[id],"good");
}

function changeCuff() {
  if (!state.ties || !state.inner || !state.dressing) return message("Finish the current care task before changing cuff status.","warn");
  if (state.attachment === "valve") return message("Blocked. Remove the speaking valve before any cuff inflation.","warn");
  if (!["none","hme"].includes(state.attachment)) return message("Finish the current treatment before changing cuff status.","warn");
  state.cuff = state.cuff === "inflated" ? "deflated" : "inflated";
  state.cleared = false;
  if (state.cuff === "inflated") return message("The preceptor and respiratory therapist restore the documented baseline cuff state and verify pressure according to the plan.","good");
  return message("The team confirms full deflation. Have the team verify exhalation through the upper airway and assess readiness before attaching a valve.");
}

function handle(action,value) {
  switch(action) {
    case "stage": navigate(Number(value)); return true;
    case "next": navigate(Math.min(state.stage + 1,4)); return true;
    case "assess": {
      if (!state.assessed.includes(value)) state.assessed.push(value);
      message(assessment.find(item => item[0] === value)[2],"good");
      break;
    }
    case "marker": {
      state.selected = Number(value);
      const id = points[state.selected].id;
      message(state.solved.includes(id) ? anatomy.find(item => item[0] === id)[2] : "");
      break;
    }
    case "unlabeled":
      state.selected = points.findIndex(point => !state.solved.includes(point.id));
      message("");
      break;
    case "answer": {
      if (points[state.selected].id !== value) {
        state.mistakes++;
        message("Try again. Trace the leader line from the numbered marker to the part it points to.","warn");
        break;
      }
      if (!state.solved.includes(value)) state.solved.push(value);
      message(anatomy.find(item => item[0] === value)[2],"good");
      break;
    }
    case "plan":
      state.ready = true;
      message("Your preceptor confirms this is supervised practice. Review the plan, indication, local policy and equipment before each change. Oxygen and nebulization are separate practice orders.","good");
      break;
    case "helper":
      state.helper = true;
      message("A trained second clinician is ready to hold the tube throughout the tie change.","good");
      break;
    case "cuff": changeCuff(); break;
    case "clearance":
      if (state.cuff !== "deflated") {
        message("The team needs full cuff deflation before confirming this trial’s exhalation route.","warn");
      } else if (!state.ties || !state.inner || !state.dressing || !["none","hme","valve"].includes(state.attachment)) {
        message("Finish the current care task before the team checks valve readiness.","warn");
      } else {
        state.cleared = true;
        message("Respiratory therapy and speech-language pathology confirm upper-airway airflow, secretion management, breathing stability and the trial plan. Alex agrees and chooses a stop signal.","good");
      }
      break;
    case "tool": changeTool(value,false); break;
    case "respond": {
      if (state.progress || state.round >= responseRounds.length) break;
      const round = responseRounds[state.round];
      const correct = Number(value) === round.correct;
      message(round.choices[Number(value)][1],correct ? "good" : "warn");
      if (correct) {
        state.round++;
        state.progress = true;
      } else state.mistakes++;
      break;
    }
    case "advance-response":
      state.progress = false;
      message("");
      return true;
  }
  return false;
}

function speak(copy) {
  if (!narration || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const speech = new SpeechSynthesisUtterance(copy.replaceAll("SpO₂","oxygen saturation"));
  speech.lang = "en-CA";
  speech.rate = .94;
  window.speechSynthesis.speak(speech);
}

function speakActivity() {
  speak(byId("activity-content").innerText);
}

function showReferences() {
  byId("reference-dialog").showModal();
  speak(byId("reference-content").innerText);
}

function showTray() {
  byId("tray-tube").textContent = tray.outer ? "Outer cannula on stand" : "Outer cannula on tray";
  byId("tray-insert").textContent = {inner:"Inner cannula fitted",obturator:"Obturator fitted · lumen blocked",none:"Lumen empty"}[tray.insert];
  byId("tray-outer").textContent = tray.outer ? "Lift tube from stand" : "Return tube to stand";
  byId("tray-inner").textContent = tray.insert === "inner" ? "Remove inner cannula" : "Fit inner cannula";
  byId("tray-obturator").textContent = tray.insert === "obturator" ? "Remove obturator" : "Fit obturator";
  byId("tray-diagram").dataset.insert = tray.insert;
  byId("tray-diagram").dataset.outer = tray.outer ? "stand" : "tray";
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  byId("theme-light").setAttribute("aria-pressed", String(theme === "light"));
  byId("theme-dark").setAttribute("aria-pressed", String(theme === "dark"));
}

if (document.documentElement?.dataset.theme === "dark") setTheme("dark");

document.addEventListener("click",event => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.id === "theme-light" || button.id === "theme-dark") {
    const theme = button.id === "theme-light" ? "light" : "dark";
    setTheme(theme);
    try {
      localStorage.setItem("airway-lab-theme", theme);
    } catch {}
    return;
  }
  if (button.dataset.close) {
    byId(button.dataset.close).close();
    if (narration) window.speechSynthesis.cancel();
    return;
  }
  const {action,val} = button.dataset;
  if (action === "sources" || button.id === "sources") return showReferences();
  if (button.id === "reset") return byId("reset-dialog").showModal();
  if (button.id === "demo") {
    demo = !demo;
    button.setAttribute("aria-pressed", String(demo));
    render();
    if (demo) byId("demo-guide").focus();
    return speakActivity();
  }
  if (button.id === "confirm-reset") {
    state = initialState();
    changeView("reset");
    tray = {outer:true,insert:"inner"};
    byId("tray-feedback").textContent = "";
    showTray();
    message("");
    byId("reset-dialog").close();
    render(true);
    return speakActivity();
  }
  if (button.id === "read") {
    if (!("speechSynthesis" in window)) {
      message("Read aloud is unavailable in this browser.","warn");
      return render();
    }
    narration = !narration;
    button.setAttribute("aria-pressed", String(narration));
    button.textContent = narration ? "◖  Stop reading" : "◖  Read aloud";
    if (!narration) return window.speechSynthesis.cancel();
    return speakActivity();
  }
  if (action === "tray") {
    showTray();
    byId("tray-dialog").showModal();
    return speak(byId("tray-copy").innerText);
  }
  if (action === "tray-part") {
    const status = byId("tray-feedback");
    if (val === "outer") {
      tray.outer = !tray.outer;
      status.textContent = "The entire tube can be handled on this stand. Clinical tube changes require an approved plan and trained staff.";
    } else if (tray.insert !== "none" && tray.insert !== val) {
      status.textContent = "Remove the fitted part before inserting the other piece.";
    } else {
      tray.insert = tray.insert === val ? "none" : val;
      status.textContent = tray.insert === "obturator" ? "The obturator guides tube insertion and blocks airflow while fitted. It must be removed immediately after insertion." : tray.insert === "inner" ? "The inner cannula provides a patent, removable liner inside the outer tube." : "The lumen is now empty on the stand.";
    }
    showTray();
    return speak(status.textContent);
  }
  if (!action) return;
  const changedStage = handle(action,val);
  render(changedStage);
  if (changedStage && !feedback) speakActivity();
  else if (demo) speak(`${feedback} ${byId("demo-instruction").textContent}`.trim());
  else if (feedback) speak(feedback);
  else if (action === "marker" || action === "unlabeled") speak(`Identify marker ${state.selected + 1}.`);
});

const drawing = byId("drawing");
document.addEventListener("dragstart",event => {
  const tool = event.target.closest('[data-tool][draggable="true"]');
  if (tool && state.stage === 2) {
    event.dataTransfer.setData("application/x-airway-equipment",tool.dataset.tool);
    event.dataTransfer.effectAllowed = "copy";
  }
});
drawing.addEventListener("dragover",event => {
  if (state.stage !== 2 || !event.dataTransfer.types.includes("application/x-airway-equipment")) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = "copy";
  drawing.classList.add("drop-target");
});
drawing.addEventListener("dragleave",event => {
  if (!drawing.contains(event.relatedTarget)) drawing.classList.remove("drop-target");
});
drawing.addEventListener("drop",event => {
  drawing.classList.remove("drop-target");
  if (state.stage !== 2) return;
  const id = event.dataTransfer.getData("application/x-airway-equipment");
  if (!id) return;
  event.preventDefault();
  changeTool(id,true);
  render();
  speak(demo ? `${feedback} ${byId("demo-instruction").textContent}`.trim() : feedback);
});
document.addEventListener("dragend",() => drawing.classList.remove("drop-target"));

byId("reference-content").innerHTML = `<p>The CNO sets Ontario nursing practice standards. RNAO publishes best practice guidelines. Adult tracheostomy references inform the equipment and airway scenarios.</p><ul>${references.map(([name,url,info]) => `<li><a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a><br>${info}</li>`).join("")}</ul>`;
render();
