let dataKeuangan = JSON.parse(localStorage.getItem('aifa_data')) || [];
let goals = JSON.parse(localStorage.getItem('aifa_goals')) || [];
let debts = JSON.parse(localStorage.getItem('aifa_debts')) || [];
let userAktif = "";
let mainChart, lineChart;

const accounts = { "Aiinoor": "170104", "famiganteng": "170304" };

function formatRp(angka) { return new Intl.NumberFormat('id-ID').format(angka); }

function toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    document.getElementById('dark-btn').innerText = document.body.classList.contains('dark-mode') ? "☀️" : "🌙";
}

function cekLogin() {
    let user = document.getElementById('user-select').value;
    let pin = document.getElementById('pin-input').value;
    if (accounts[user] === pin) {
        userAktif = user;
        document.getElementById('login-screen').style.display = 'none';
        document.getElementById('main-app').style.display = 'block';
        document.getElementById('user-info').innerText = "Hi, " + userAktif;
        initCharts();
        renderData();
    } else { alert("PIN Salah!"); }
}

function initCharts() {
    const ctxMain = document.getElementById('mainChart').getContext('2d');
    mainChart = new Chart(ctxMain, {
        type: 'doughnut',
        data: { labels: ['Masuk', 'Keluar'], datasets: [{ data: [1, 1], backgroundColor: ['#27ae60', '#c0392b'], borderWidth: 0 }] },
        options: { cutout: '75%', plugins: { legend: { display: false } } }
    });

    const ctxLine = document.getElementById('lineChart').getContext('2d');
    lineChart = new Chart(ctxLine, {
        type: 'line',
        data: { labels: [], datasets: [{ data: [], borderColor: '#27ae60', tension: 0.4, fill: true, backgroundColor: 'rgba(39, 174, 96, 0.05)', pointRadius: 2 }] },
        options: { plugins: { legend: { display: false } }, scales: { x: { display: false }, y: { display: false } } }
    });
    updateCharts();
}

function updateCharts() {
    let m = 0, k = 0, harian = {};
    dataKeuangan.forEach(i => {
        if (i.tipe === 'Masuk') m += i.nom; else k += i.nom;
        if (!harian[i.tgl]) harian[i.tgl] = 0;
        harian[i.tgl] += (i.tipe === 'Masuk' ? i.nom : -i.nom);
    });
    mainChart.data.datasets[0].data = [m || 1, k || 1];
    mainChart.update();

    let labels = Object.keys(harian), values = [], run = 0;
    labels.forEach(tgl => { run += harian[tgl]; values.push(run); });
    lineChart.data.labels = labels;
    lineChart.data.datasets[0].data = values;
    lineChart.data.datasets[0].borderColor = values[values.length-1] >= (values[0] || 0) ? '#27ae60' : '#c0392b';
    lineChart.update();
}

function inputData(tipe) {
    let ket = document.getElementById('ket').value;
    let nom = parseInt(document.getElementById('nom').value);
    let kat = document.getElementById('kat').value;
    if (!ket || isNaN(nom)) return alert("Isi data!");

    // Logika Khusus Hutang/Piutang
    if (kat === "Hutang") {
        debts.push({ ket, nom, tipe: 'Hutang', status: 'Belum Lunas' });
        tipe = 'Masuk'; // Hutang nambah saldo
    } else if (kat === "Piutang") {
        debts.push({ ket, nom, tipe: 'Piutang', status: 'Belum Lunas' });
        tipe = 'Keluar'; // Piutang ngurangin saldo
    }

    dataKeuangan.push({ 
        tipe, ket, nom, kat, dmp: document.getElementById('dompet').value, 
        inputBy: userAktif, tgl: new Date().toLocaleDateString('id-ID') 
    });
    
    localStorage.setItem('aifa_data', JSON.stringify(dataKeuangan));
    localStorage.setItem('aifa_debts', JSON.stringify(debts));
    renderData();
    updateCharts();
    document.getElementById('ket').value = "";
    document.getElementById('nom').value = "";
}

function renderData() {
    let list = document.getElementById('list-transaksi'), saldoEl = document.getElementById('saldo-total');
    let hList = document.getElementById('debt-list'), totalM = 0, totalK = 0, tH = 0, tP = 0;
    let search = document.getElementById('search-box').value.toLowerCase();
    list.innerHTML = ""; hList.innerHTML = "";

    dataKeuangan.forEach(i => {
        if (i.tipe === "Masuk") totalM += i.nom; else totalK += i.nom;
        if (i.ket.toLowerCase().includes(search)) {
            list.insertAdjacentHTML('afterbegin', `<li><div><b>${i.ket}</b><br><small>${i.tgl}</small></div> <span class="${i.tipe === 'Masuk' ? 'hijau' : 'merah'}">Rp ${formatRp(i.nom)}</span></li>`);
        }
    });

    debts.forEach((d, idx) => {
        if (d.status === 'Belum Lunas') {
            if (d.tipe === 'Hutang') tH += d.nom; else tP += d.nom;
            hList.innerHTML += `<div class="debt-item"><div><b>${d.ket}</b><br><small>${d.tipe}</small></div> <div>Rp ${formatRp(d.nom)} <button onclick="lunas(${idx})" class="lunas-btn">Lunas</button></div></div>`;
        }
    });

    let saldo = totalM - totalK;
    saldoEl.innerText = "Rp " + formatRp(saldo);
    document.getElementById('total-hutang').innerText = "Rp " + formatRp(tH);
    document.getElementById('total-piutang').innerText = "Rp " + formatRp(tP);
    document.getElementById('zakat-info').innerText = "Estimasi Zakat (2.5%): Rp " + formatRp(Math.floor(saldo * 0.025));
    renderGoals(saldo);
}

function lunas(idx) {
    if (confirm("Udah dibayar/diterima lunas?")) {
        let d = debts[idx];
        // Jika hutang lunas -> Saldo Keluar (Bayar)
        // Jika piutang lunas -> Saldo Masuk (Terima)
        dataKeuangan.push({
            tipe: d.tipe === 'Hutang' ? 'Keluar' : 'Masuk',
            ket: "PELUNASAN: " + d.ket,
            nom: d.nom,
            kat: 'Lainnya',
            dmp: 'Tunai',
            inputBy: userAktif,
            tgl: new Date().toLocaleDateString('id-ID')
        });
        debts.splice(idx, 1);
        localStorage.setItem('aifa_data', JSON.stringify(dataKeuangan));
        localStorage.setItem('aifa_debts', JSON.stringify(debts));
        renderData();
        updateCharts();
    }
}

function tambahGoal() {
    let n = prompt("Target?"), t = prompt("Nominal?");
    if (n && t) { goals.push({ nama: n, target: parseInt(t) }); localStorage.setItem('aifa_goals', JSON.stringify(goals)); renderData(); }
}

function renderGoals(saldo) {
    const cont = document.getElementById('goal-list'); cont.innerHTML = "";
    goals.forEach((g, i) => {
        let p = Math.min((saldo / g.target) * 100, 100).toFixed(1);
        cont.innerHTML += `<div class="goal-item" style="display:flex;justify-content:space-between"><div><b>${g.nama}</b><br><small>${p}%</small></div><button onclick="hapusGoal(${i})" style="background:none;color:red">✕</button></div>`;
    });
}

function hapusGoal(i) { goals.splice(i, 1); localStorage.setItem('aifa_goals', JSON.stringify(goals)); renderData(); }
function exportToExcel() {
    let csv = "Tanggal,Ket,Tipe,Nominal\n";
    dataKeuangan.forEach(i => csv += `${i.tgl},${i.ket},${i.tipe},${i.nom}\n`);
    let a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], {type:'text/csv'})); a.download = "AIFA.csv"; a.click();
}
function hapusSemua() { if(confirm("Reset?")) { localStorage.clear(); location.reload(); } }
