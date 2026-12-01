/* global catalogueClips */
const element = id => document.getElementById(id);
const family = element("family");
const picker = element("record");
const canvas = element("stage");
const context = canvas.getContext("2d");
const slider = element("frame");
const counter = element("count");
const play = element("play");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let clip, sheet, frame = 0, previousTime = 0, animation = 0, playing = !reducedMotion.matches;

for (const name of [...new Set(catalogueClips.map(item => item.category))]) {
    family.add(new Option(name, name));
}

function draw() {
    if (!sheet) return;
    const [width, height] = clip.cell;
    context.clearRect(0, 0, width, height);
    context.drawImage(sheet, (frame % clip.columns) * width, Math.floor(frame / clip.columns) * height,
        width, height, 0, 0, width, height);
    slider.value = frame;
    counter.value = (frame + 1) + " / " + clip.frames;
    slider.setAttribute("aria-valuetext", "Pose " + (frame + 1) + " sur " + clip.frames);
}

function tick(now) {
    if (!previousTime) previousTime = now;
    const elapsed = Math.floor((now - previousTime) * clip.fps / 1000);
    if (elapsed > 0) {
        frame = (frame + elapsed) % clip.frames;
        previousTime += elapsed * 1000 / clip.fps;
        draw();
    }
    animation = requestAnimationFrame(tick);
}

function syncPlayback() {
    cancelAnimationFrame(animation);
    previousTime = 0;
    play.textContent = playing ? "Pause" : "Lire";
    if (playing && sheet && !document.hidden) animation = requestAnimationFrame(tick);
}

function select(id) {
    clip = catalogueClips.find(item => item.id === id);
    const selected = clip;
    frame = 0; sheet = null;
    canvas.width = clip.cell[0]; canvas.height = clip.cell[1];
    element("id").textContent = clip.id + " · " + clip.category;
    element("name").textContent = clip.name;
    element("motion").textContent = clip.motion + " · " + clip.fps + " images/s";
    element("atlas").href = clip.file;
    slider.max = clip.frames - 1; slider.value = 0; counter.value = "1 / " + clip.frames;
    element("error").hidden = true;
    syncPlayback();
    const image = new Image();
    image.onload = () => {
        if (clip !== selected) return;
        sheet = image; draw(); syncPlayback();
    };
    image.onerror = () => {
        if (clip !== selected) return;
        element("error").textContent = "Impossible de charger la planche de " + clip.id + ".";
        element("error").hidden = false;
    };
    image.src = clip.file;
}

function populate(id) {
    const choices = catalogueClips.filter(item => !family.value || item.category === family.value);
    picker.replaceChildren(...choices.map(item => new Option(item.id + " · " + item.name, item.id)));
    if (choices.some(item => item.id === id)) picker.value = id;
    select(picker.value);
}

function showLocation() {
    const id = location.hash.slice(1).toUpperCase();
    const match = catalogueClips.find(item => item.id === id);
    if (match && family.value && family.value !== match.category) family.value = "";
    populate(id);
}

function choosePose(index) {
    playing = false;
    syncPlayback();
    frame = index;
    draw();
}

play.onclick = () => { playing = !playing; syncPlayback(); };
element("step").onclick = () => choosePose((frame + 1) % clip.frames);
slider.oninput = () => choosePose(Number(slider.value));
family.onchange = () => { populate(picker.value); history.replaceState(null, "", "#" + picker.value); };
picker.onchange = () => { select(picker.value); history.replaceState(null, "", "#" + picker.value); };
document.addEventListener("visibilitychange", syncPlayback);
reducedMotion.addEventListener("change", () => { playing = !reducedMotion.matches; syncPlayback(); });
window.addEventListener("hashchange", showLocation);
showLocation();
