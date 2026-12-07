const track = document.querySelector('#track');
const carLayer = document.querySelector('#track-cars');
const trackCount = document.querySelector('#track-count');
const carCount = document.querySelector('#car-count');
const form = document.querySelector('#cars-form');
const editor = document.querySelector('#lineup-editor');
const rows = document.querySelector('#car-rows');
const add = document.querySelector('#add');
const play = document.querySelector('#play');
const apply = document.querySelector('#apply');
const reset = document.querySelector('#reset');
const status = document.querySelector('#race-status');
const dialog = document.querySelector('#winner-dialog');
const winnerCar = document.querySelector('#winner-car');
const winnerName = document.querySelector('#winner-name');
const keep = document.querySelector('#keep');
const remove = document.querySelector('#remove');
const carTemplate = document.querySelector('#toy-car');

const palette = {
    Red: '#e9514f', Blue: '#4298fd', Gold: '#f7be42', Green: '#47c99b',
    Purple: '#a984ff', Silver: '#b5c4d4', Orange: '#ff822f', Pink: '#fa79b0',
    Teal: '#19bac7', Yellow: '#f7ea55', Brown: '#a76e4d', Black: '#37414e',
    White: '#f2f5f8'
};
let originalCars = ['Red Rocket', 'Blue Streak', 'Gold Rush', 'Jade Jet', 'Violet Volt', 'Silver Bullet']
    .map((name, index) => ({ name, color: Object.values(palette)[index] }));
let cars = [...originalCars];
let winner = null;

function addRow(car = { name: '', color: palette.Red }) {
    const row = document.createElement('div');
    row.className = 'car-editor-row';
    const name = document.createElement('input');
    name.className = 'form-control';
    name.placeholder = 'Car name';
    name.setAttribute('aria-label', 'Car name');
    name.value = car.name;
    const paint = document.createElement('select');
    paint.className = 'form-select';
    paint.setAttribute('aria-label', 'Paint color');
    Object.entries(palette).forEach(([label, color]) => paint.add(new Option(label, color)));
    paint.add(new Option('Custom', 'custom'));
    const custom = document.createElement('input');
    custom.type = 'color';
    custom.className = 'paint-custom';
    custom.setAttribute('aria-label', 'Custom paint color');
    custom.value = car.color;
    paint.value = Object.values(palette).includes(car.color) ? car.color : 'custom';
    const showCustom = () => { custom.hidden = paint.value !== 'custom'; };
    paint.addEventListener('change', showCustom);
    showCustom();

    const discard = document.createElement('button');
    discard.type = 'button';
    discard.className = 'btn btn-outline-secondary discard-car';
    discard.textContent = '×';
    discard.setAttribute('aria-label', 'Delete car from editor');
    discard.addEventListener('click', () => {
        row.remove();
        add.focus();
    });
    row.append(name, paint, discard, custom);
    rows.append(row);
    return name;
}

function renderEditor() {
    rows.replaceChildren();
    cars.forEach(addRow);
}

function makeCar(car) {
    const model = carTemplate.content.firstElementChild.cloneNode(true);
    model.style.setProperty('--car-color', car.color);
    return model;
}

function showCount(remaining) {
    trackCount.textContent = remaining + ' on the belt';
}

function project(x, depth) {
    const beltWidth = 0.91 - depth * 0.39;
    return { left: 50 + x * beltWidth * 100, top: 84 - depth * 58 };
}

function paintCar(racer, x = racer.x, depth = racer.depth, angle = racer.angle) {
    const point = project(x, depth);
    racer.element.style.left = point.left + '%';
    racer.element.style.top = point.top + '%';
    racer.element.style.transform = 'translate(-50%, -50%) scale(' + (1 - depth * 0.49) + ')';
    racer.model.style.transform = 'rotate(' + angle + 'deg)';
    racer.element.style.zIndex = String(Math.round(200 - depth * 100));
}

function renderLineup() {
    const columns = Math.min(cars.length, 6);
    const rowCount = Math.ceil(cars.length / 6);
    const spacing = Math.min(0.19, 0.73 / Math.max(1, columns - 1));
    const carWidth = Math.min(16, spacing * 87);
    carLayer.replaceChildren();
    const racers = cars.map((car, index) => {
        const element = document.createElement('div');
        element.className = 'car-position';
        element.style.width = carWidth + '%';
        const label = document.createElement('span');
        label.className = 'racer-name';
        label.textContent = car.name;
        const model = makeCar(car);
        element.append(model, label);
        carLayer.append(element);
        const row = Math.floor(index / 6);
        const count = Math.min(6, cars.length - row * 6);
        const racer = {
            car, element, model, x: (index % 6 - (count - 1) / 2) * spacing,
            depth: 0.11 + row * Math.min(0.19, 0.56 / Math.max(1, rowCount - 1)),
            vx: 0, vy: 0, spin: 0, angle: 90, phase: index * 2.37, launched: false
        };
        paintCar(racer);
        return racer;
    });
    carCount.textContent = '(' + cars.length + ')';
    showCount(cars.length);
    play.disabled = cars.length === 0;
    return racers;
}

function restoreCars(message) {
    cars = [...originalCars];
    renderEditor();
    renderLineup();
    status.textContent = message;
}

add.addEventListener('click', () => addRow().focus());
form.addEventListener('submit', event => {
    event.preventDefault();
    const lineup = [...rows.children].map(row => {
        const [name, paint, , custom] = row.children;
        return { name: name.value.trim(), color: paint.value === 'custom' ? custom.value : paint.value };
    }).filter(car => car.name);
    if (!lineup.length) {
        status.textContent = 'Enter at least one car name.';
        (rows.querySelector('input') || addRow()).focus();
        return;
    }
    originalCars = lineup;
    restoreCars('Lineup applied. Ready to race.');
});
reset.addEventListener('click', () => restoreCars('Lineup restored. Ready to race.'));

function returnToStart(removeWinner) {
    if (removeWinner) {
        cars = cars.filter(car => car !== winner);
        renderEditor();
    }
    renderLineup();
    dialog.close();
    status.textContent = cars.length ? 'Ready to race.' : 'Add cars or reset the race to play again.';
    (cars.length ? play : reset).focus();
}

keep.addEventListener('click', () => returnToStart(false));
remove.addEventListener('click', () => returnToStart(true));
dialog.addEventListener('cancel', event => {
    event.preventDefault();
    returnToStart(false);
});

function bumpCars(first, second, width) {
    const dx = second.x - first.x;
    const dy = (second.depth - first.depth) * 0.82;
    const distance = Math.hypot(dx, dy);
    if (distance >= width) return;
    const nx = distance ? dx / distance : 1;
    const ny = distance ? dy / distance : 0;
    const separation = (width - distance) / 2;
    first.x -= nx * separation;
    second.x += nx * separation;
    first.depth -= ny * separation / 0.82;
    second.depth += ny * separation / 0.82;
    const closingSpeed = (first.vx - second.vx) * nx + (first.vy - second.vy) * ny;
    if (closingSpeed <= 0) return;
    first.vx -= nx * closingSpeed;
    second.vx += nx * closingSpeed;
    first.vy -= ny * closingSpeed;
    second.vy += ny * closingSpeed;
    first.spin -= closingSpeed * 380;
    second.spin += closingSpeed * 380;
}

function launch(racer, reducedMotion) {
    racer.launched = true;
    racer.element.classList.add('launched');
    if (reducedMotion) return;
    const burst = document.createElement('span');
    burst.className = 'race-burst';
    burst.style.left = project(racer.x, 1).left + '%';
    carLayer.append(burst);
    burst.addEventListener('animationend', () => burst.remove(), { once: true });
}

play.addEventListener('click', () => {
    const racers = renderLineup();
    const order = [...racers];
    for (let index = order.length - 1; index > 0; index--) {
        const swap = Math.floor(Math.random() * (index + 1));
        [order[index], order[swap]] = [order[swap], order[index]];
    }
    play.disabled = apply.disabled = reset.disabled = editor.disabled = true;
    track.classList.add('running');
    status.textContent = 'Race in progress.';

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const interval = Math.max(0.35, 3.4 / Math.max(1, racers.length - 1));
    const start = performance.now();
    let previous = start;
    let eliminated = 0;
    const width = Math.min(0.15, 0.73 / Math.max(1, Math.min(6, racers.length) - 1));

    function animate(now) {
        const elapsed = (now - start) / 1000;
        const dt = Math.min((now - previous) / 1000, 0.04);
        previous = now;
        const remaining = order.slice(eliminated);
        const nextOut = remaining.length > 1 ? remaining[0] : null;
        const launchTime = 2 + eliminated * interval;

        if (!reducedMotion) {
            remaining.forEach(racer => {
                racer.vx += (Math.sin(elapsed * 5 + racer.phase) * 1.5 - racer.x * 4 - racer.vx * 2) * dt;
                const target = racer === nextOut && elapsed > launchTime - 1 ? 1.09 : 0.32 + Math.sin(elapsed * 3 + racer.phase) * 0.21;
                racer.vy += ((target - racer.depth) * 10 - racer.vy * 3) * dt;
                racer.x += racer.vx * dt;
                racer.depth += racer.vy * dt;
            });
            remaining.forEach((racer, index) => {
                for (let other = index + 1; other < remaining.length; other++) {
                    bumpCars(racer, remaining[other], width);
                }
                racer.x = Math.max(-0.4, Math.min(0.4, racer.x));
                racer.depth = Math.max(0.09, Math.min(0.98, racer.depth));
                racer.angle += (racer.spin + (90 + racer.vx * 35 - racer.angle) * 4) * dt;
                racer.spin *= Math.exp(-3 * dt);
                paintCar(racer);
            });
        }

        if (nextOut && elapsed >= launchTime) {
            paintCar(nextOut, nextOut.x, 0.98, nextOut.angle);
            launch(nextOut, reducedMotion);
            eliminated++;
            showCount(racers.length - eliminated);
        }

        if (eliminated === racers.length - 1 && elapsed >= (eliminated ? 2 + (eliminated - 1) * interval + 0.65 : 1.1)) {
            track.classList.remove('running');
            winner = order[order.length - 1].car;
            status.textContent = winner.name + ' wins!';
            winnerCar.replaceChildren(makeCar(winner));
            winnerName.textContent = winner.name;
            play.disabled = apply.disabled = reset.disabled = editor.disabled = false;
            dialog.showModal();
            return;
        }
        requestAnimationFrame(animate);
    }

    requestAnimationFrame(animate);
});

renderEditor();
renderLineup();


