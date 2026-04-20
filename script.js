let transactions = JSON.parse(localStorage.getItem('aifa_final_tx')) || [];
let agenda = JSON.parse(localStorage.getItem('aifa_final_ag')) || [];
let currentPhoto = null;

// 1. LOGIN & JAM BANDUNG
let userName = localStorage.getItem('aifa_user');
if (!userName) {
    userName = prompt("Saha nami anjeun? (Ihsan/Aii)").toLowerCase();
    localStorage.setItem('aifa_user', userName);
}
document.getElementById('welcome-msg').innerText = `Sampurasun ${userName === 'aii' ? 'Aii' : 'Ihsan'}!`;

function updateClock() {
    const now = new Date();
    const options = { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false };
    document.getElementById('clock-bandung').innerText = "Waktos Bandung: " + now.toLocaleTimeString('id-ID', options);
}
setInterval(updateClock, 1000);

// 2. FOTO LOGIC
function previewImage(event) {
    const reader = new FileReader();
    reader.onload = () => {
        document.getElementById('image-preview-container').innerHTML = `<img src="${reader.result}">`;
        currentPhoto = reader.result;
    };
    reader.readAsDataURL(event.target.files[0]);
}

// 3. TRANSAKSI LOGIC
function addTx(tipe) {
    const note = document.getElementById('tx-note').value;
    const amount = parseInt(document.getElementById('tx-amount').value);
    const date = new Date().toISOString().split('T')[0];
    
    if (note && amount) {
        transactions.push({ id: Date.now(), note, amount, tipe, date, photo: currentPhoto });
        currentPhoto = null;
        document.getElementById('image-preview-container').innerHTML = '';
        document.getElementById('tx-note').value = '';
        document.getElementById('tx-amount').value = '';
        renderSemua();
    }
}

// 4. AGENDA LOGIC
function addAgenda() {
    const note = document.getElementById('agenda-note').value;
    const date = document.getElementById('calendar-picker').value;
    if (note && date) {
        agenda.push({ id: Date.now(), note, date });
        document.getElementById('agenda-note').value = '';
        updateAgenda();
        localStorage.setItem('aifa_final_ag', JSON.stringify(agenda));
    }
}

function updateAgenda() {
    const selectedDate = document.getElementById('calendar-picker').value;
    const container = document.getElementById('agenda-list');
    container.innerHTML = selectedDate ? `<strong>Agenda ${selectedDate}:</strong>` : "Pilih tanggal kanggo nempo agenda.";
    
    agenda.filter(a => a.date === selectedDate).forEach(a => {
        container.innerHTML += `<div class="agenda-item"><span>📌 ${a.note}</span> <small onclick="deleteAgenda(${a.id})" style="color:red; cursor:pointer;">Hapus</small></div>`;
    });
}

function deleteAgenda(id) {
    agenda = agenda.filter(a => a.id !== id);
    localStorage.setItem('aifa_final_ag', JSON.stringify(agenda));
    updateAgenda();
}

// 5. RENDER ENGINE
function renderSemua() {
    localStorage.setItem('aifa_final_tx', JSON.stringify(transactions));
    let total = 0;
    let stats = { d: 0, w: 0, m: 0, y: 0 };
    const now = new Date();
    
    const hist = document.getElementById('tx-history');
    hist.innerHTML = '';

    transactions.forEach(t => {
        const tDate = new Date(t.date);
        const val = t.tipe === 'masuk' ? t.amount : -t.amount;
        total += val;

        // Stats calculation
        const diff = Math.floor((now - tDate) / 86400000);
        if (diff === 0) stats.d += val;
        if (diff <= 7) stats.w += val;
        if (tDate.getMonth() === now.getMonth()) stats.m += val;
        if (tDate.getFullYear() === now.getFullYear()) stats.y += val;

        const photoHtml = t.photo ? `<img src="${t.photo}" class="history-img" onclick="window.open('${t.photo}')">` : '';
        hist.innerHTML += `<li><div style="display:flex; align-items:center;">${photoHtml}<span>${t.note}<br><small>${t.date}</small></span></div><b style="color:${t.tipe==='masuk'?'#2ecc71':'#e74c3c'}">Rp ${t.amount.toLocaleString()}</b></li>`;
    });

    document.getElementById('display-saldo').innerText = `Rp ${total.toLocaleString()}`;
    document.getElementById('stat-day').innerText = `Rp ${stats.d.toLocaleString()}`;
    document.getElementById('stat-week').innerText = `Rp ${stats.w.toLocaleString()}`;
    document.getElementById('stat-month').innerText = `Rp ${stats.m.toLocaleString()}`;
    document.getElementById('stat-year').innerText = `Rp ${stats.y.toLocaleString()}`;
}

function exportCSV() {
    let csv = "sep=,\nTanggal,Katerangan,Tipe,Jumlah\n";
    transactions.forEach(t => csv += `${t.date},${t.note},${t.tipe},${t.amount}\n`);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Laporan_Aifa_${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
}

function resetApp() { if(confirm("Reset sadaya data?")) { localStorage.clear(); location.reload(); } }

// 6. WEDDING COUNTDOWN
setInterval(() => {
    const diff = new Date("2026-06-14") - new Date();
    const d = Math.floor(diff / 86400000);
    document.getElementById('wedding-timer').innerText = `💍 ${d} dinten deui ka Akad (14 Juni 2026)`;
}, 1000);

window.onload = () => { renderSemua(); updateClock(); };