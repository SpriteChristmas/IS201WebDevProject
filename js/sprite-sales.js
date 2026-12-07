const stateRows = [
    'AK -- -- -- -- -- -- -- -- -- -- ME',
    '-- WA ID MT ND MN WI MI -- VT NH MA',
    '-- OR NV WY SD IA IL IN OH NY CT RI',
    '-- CA UT CO NE MO KY WV PA NJ DE --',
    '-- -- AZ NM KS AR TN VA MD -- -- --',
    '-- -- -- -- OK LA MS AL NC SC -- --',
    'HI -- -- -- TX -- -- -- GA -- -- --',
    '-- -- -- -- -- -- -- -- FL -- -- --'
];
const names = {
    AK: 'Alaska', ME: 'Maine', WA: 'Washington', ID: 'Idaho', MT: 'Montana',
    ND: 'North Dakota', MN: 'Minnesota', WI: 'Wisconsin', MI: 'Michigan',
    VT: 'Vermont', NH: 'New Hampshire', MA: 'Massachusetts', OR: 'Oregon',
    NV: 'Nevada', WY: 'Wyoming', SD: 'South Dakota', IA: 'Iowa', IL: 'Illinois',
    IN: 'Indiana', OH: 'Ohio', NY: 'New York', CT: 'Connecticut', RI: 'Rhode Island',
    CA: 'California', UT: 'Utah', CO: 'Colorado', NE: 'Nebraska', MO: 'Missouri',
    KY: 'Kentucky', WV: 'West Virginia', PA: 'Pennsylvania', NJ: 'New Jersey',
    DE: 'Delaware', AZ: 'Arizona', NM: 'New Mexico', KS: 'Kansas', AR: 'Arkansas',
    TN: 'Tennessee', VA: 'Virginia', MD: 'Maryland', OK: 'Oklahoma',
    LA: 'Louisiana', MS: 'Mississippi', AL: 'Alabama', NC: 'North Carolina',
    SC: 'South Carolina', HI: 'Hawaii', TX: 'Texas', GA: 'Georgia', FL: 'Florida'
};
// U.S. Census Bureau resident population estimates, July 1, 2025 (Vintage 2025).
const populations = {
    AK: 737270, AL: 5193088, AR: 3114791, AZ: 7623818, CA: 39355309,
    CO: 6012561, CT: 3688496, DE: 1059952, FL: 23462518, GA: 11302748,
    HI: 1432820, IA: 3238387, ID: 2029733, IL: 12719141, IN: 6973333,
    KS: 2977220, KY: 4606864, LA: 4618189, MA: 7154084, MD: 6265347,
    ME: 1414874, MI: 10127884, MN: 5830405, MO: 6270541, MS: 2954160,
    MT: 1144694, NC: 11197968, ND: 799358, NE: 2018006, NH: 1415342,
    NJ: 9548215, NM: 2125498, NV: 3282188, NY: 20002427, OH: 11900510,
    OK: 4123288, OR: 4273586, PA: 13059432, RI: 1114521, SC: 5570274,
    SD: 935094, TN: 7315076, TX: 31709821, UT: 3538904, VA: 8880107,
    VT: 644663, WA: 8001020, WI: 5972787, WV: 1766147, WY: 588753,
};
const regularCasesPerThousand = 5;
const cranberrySeasonMultiplier = 4.3;

const states = stateRows.flatMap((line, row) => line.split(' ').flatMap((code, column) => {
    if (code === '--') return [];
    const population = populations[code];
    const regular = Math.round(population * regularCasesPerThousand / 1000);
    return [{
        code, name: names[code], row: row + 1, column: column + 1, population, regular,
        holiday: Math.round(regular * cranberrySeasonMultiplier)
    }];
}));

const displayCases = new Intl.NumberFormat('en-US');
const maxCases = Math.max(...states.map(state => state.holiday));
const regularTotal = states.reduce((total, state) => total + state.regular, 0);
const holidayTotal = states.reduce((total, state) => total + state.holiday, 0);
const selection = document.querySelector('#state-sales');

document.querySelector('#regular-total').textContent = displayCases.format(regularTotal) + ' cases per month';
document.querySelector('#holiday-total').textContent = displayCases.format(holidayTotal) +
    ' cases per month · ' + (holidayTotal / regularTotal).toFixed(1) + '× regular season';

function showState(state) {
    selection.textContent = state.name + ' — Population: ' + displayCases.format(state.population) +
        '. Regular: ' + displayCases.format(state.regular) +
        ' cases. Cranberry season: ' + displayCases.format(state.holiday) +
        ' cases (' + (state.holiday / state.regular).toFixed(1) + '×).';
    document.querySelectorAll('.sales-tile').forEach(tile => {
        tile.setAttribute('aria-pressed', String(tile.dataset.state === state.code));
    });
}

for (const period of ['regular', 'holiday']) {
    const map = document.querySelector('#' + period + '-map');
    for (const state of states) {
        const tile = document.createElement('button');
        const intensity = Math.round(state[period] / maxCases * 100);
        tile.type = 'button';
        tile.className = 'sales-tile';
        tile.dataset.state = state.code;
        tile.textContent = state.code;
        tile.title = state.name + ': ' + displayCases.format(state[period]) + ' cases';
        tile.setAttribute('aria-label', tile.title + ' per month');
        tile.setAttribute('aria-pressed', 'false');
        tile.style.gridArea = state.row + ' / ' + state.column;
        tile.style.setProperty('--sales-intensity', intensity + '%');
        tile.style.color = intensity >= 60 ? '#fff' : '#27151b';
        tile.addEventListener('click', () => showState(state));
        map.append(tile);
    }
}

document.querySelector('#download-sales').addEventListener('click', () => {
    const csv = ['Country,State,July 2025 Population,Season,Monthly Cases,Data Type', ...states.flatMap(state => [
        'United States,' + state.name + ',' + state.population + ',Regular season,' + state.regular + ',Simulated',
        'United States,' + state.name + ',' + state.population + ',Sprite Cranberry season,' + state.holiday + ',Simulated'
    ])].join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sprite-sales-simulated.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
});
