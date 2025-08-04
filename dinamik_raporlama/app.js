// Form ve tablo işlemleri için modüler yapı
const raporForm = document.getElementById('raporForm');
const raporTablo = document.getElementById('raporTablo').getElementsByTagName('tbody')[0];
const exportExcelBtn = document.getElementById('exportExcel');
const exportCSVBtn = document.getElementById('exportCSV');
const kategoriSelect = document.getElementById('kategori');
const digerMaddeDiv = document.getElementById('digerMaddeDiv');
const digerMaddeInput = document.getElementById('digerMadde');
const tarihInput = document.getElementById('tarih');
const tabloFiltreInput = document.getElementById('tabloFiltre');
const toplamTutarSpan = document.getElementById('toplamTutar');
const kategoriFiltreInput = document.getElementById('kategoriFiltre');
const tarihBaslangicInput = document.getElementById('tarihBaslangic');
const tarihBitisInput = document.getElementById('tarihBitis');
const ths = document.querySelectorAll('th.sortable');

let raporVerileri = [];
let raporGrafik = null;

let siralama = { kolon: null, yon: 'asc' };

ths.forEach(th => {
    th.addEventListener('click', function() {
        const kolon = th.getAttribute('data-sort');
        if (siralama.kolon === kolon) {
            siralama.yon = siralama.yon === 'asc' ? 'desc' : 'asc';
        } else {
            siralama.kolon = kolon;
            siralama.yon = 'asc';
        }
        ths.forEach(t => t.classList.remove('sorted-asc', 'sorted-desc'));
        th.classList.add(siralama.yon === 'asc' ? 'sorted-asc' : 'sorted-desc');
        tabloyuGuncelle();
    });
});

[kategoriFiltreInput, tarihBaslangicInput, tarihBitisInput].forEach(input => {
    input.addEventListener('input', tabloyuGuncelle);
});

// Tarihi otomatik olarak bugünün tarihiyle doldur
window.addEventListener('DOMContentLoaded', () => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    tarihInput.value = `${yyyy}-${mm}-${dd}`;
    tarihInput.setAttribute('data-default', `${yyyy}-${mm}-${dd}`);
    grafikGuncelle();
});

// Form resetlendiğinde tarih alanı sıfırlanmasın
raporForm.addEventListener('reset', function(e) {
    setTimeout(() => {
        const current = tarihInput.value;
        if (!current) {
            tarihInput.value = tarihInput.getAttribute('data-default');
        }
    }, 0);
});

// Kategori seçimine göre Diğer kutucuğunu göster/gizle
kategoriSelect.addEventListener('change', function() {
    if (this.value === 'Diğer') {
        digerMaddeDiv.style.display = 'flex';
    } else {
        digerMaddeDiv.style.display = 'none';
        digerMaddeInput.value = '';
    }
});

function formVeriAl() {
    let kategori = raporForm.kategori.value;
    if (kategori === 'Diğer') {
        kategori = digerMaddeInput.value.trim() ? digerMaddeInput.value.trim() : 'Diğer';
    }
    return {
        isim: raporForm.isim.value.trim(),
        tarih: raporForm.tarih.value,
        kategori: kategori,
        tutar: raporForm.tutar.value.trim()
    };
}

function formValidasyon(veri) {
    if (!veri.isim) {
        alert('İsim alanı boş bırakılamaz.');
        return false;
    }
    if (!veri.tarih) {
        alert('Tarih seçilmelidir.');
        return false;
    }
    if (!veri.kategori) {
        alert('Kategori seçilmelidir.');
        return false;
    }
    if (raporForm.kategori.value === 'Diğer' && !digerMaddeInput.value.trim()) {
        alert('Diğer maddeyi belirtmelisiniz.');
        return false;
    }
    if (!veri.tutar || isNaN(veri.tutar) || Number(veri.tutar) < 0) {
        alert('Tutar geçerli bir sayı olmalıdır ve negatif olamaz.');
        return false;
    }
    return true;
}

function tabloyaSatirEkle(veri, index) {
    const yeniSatir = raporTablo.insertRow();
    yeniSatir.insertCell().textContent = veri.isim;
    yeniSatir.insertCell().textContent = veri.tarih;
    yeniSatir.insertCell().textContent = veri.kategori;
    yeniSatir.insertCell().textContent = Number(veri.tutar).toFixed(2);
    const silCell = yeniSatir.insertCell();
    const silBtn = document.createElement('button');
    silBtn.textContent = 'Sil';
    silBtn.className = 'rapor-sil-btn';
    silBtn.onclick = function() {
        raporVerileri.splice(index, 1);
        tabloyuGuncelle();
    };
    silCell.appendChild(silBtn);
}

function grafikGuncelle() {
    const kategoriToplam = {};
    raporVerileri.forEach(veri => {
        if (!kategoriToplam[veri.kategori]) kategoriToplam[veri.kategori] = 0;
        kategoriToplam[veri.kategori] += Number(veri.tutar);
    });
    const labels = Object.keys(kategoriToplam);
    const data = Object.values(kategoriToplam);
    const renkler = [
        '#1976d2', '#43a047', '#fbc02d', '#e53935', '#8e24aa', '#00897b', '#fb8c00', '#6d4c41'
    ];
    if (raporGrafik) raporGrafik.destroy();
    const ctx = document.getElementById('raporGrafik').getContext('2d');
    raporGrafik = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: renkler,
                borderWidth: 1
            }]
        },
        options: {
            plugins: {
                legend: {
                    display: true,
                    position: 'bottom',
                    labels: {
                        font: { size: 14 }
                    }
                }
            }
        }
    });
}

function tabloyuGuncelle() {
    raporTablo.innerHTML = '';
    let toplam = 0;
    let filtre = tabloFiltreInput.value.trim().toLowerCase();
    let kategoriFiltre = kategoriFiltreInput.value;
    let tarihBaslangic = tarihBaslangicInput.value;
    let tarihBitis = tarihBitisInput.value;
    let veriler = raporVerileri.map((v, i) => ({...v, _i: i}));
    // Filtreleme
    veriler = veriler.filter(veri => {
        const satirStr = `${veri.isim} ${veri.tarih} ${veri.kategori} ${veri.tutar}`.toLowerCase();
        if (filtre && !satirStr.includes(filtre)) return false;
        if (kategoriFiltre && veri.kategori !== kategoriFiltre) return false;
        if (tarihBaslangic && veri.tarih < tarihBaslangic) return false;
        if (tarihBitis && veri.tarih > tarihBitis) return false;
        return true;
    });
    // Sıralama
    if (siralama.kolon) {
        veriler.sort((a, b) => {
            let valA = a[siralama.kolon];
            let valB = b[siralama.kolon];
            if (siralama.kolon === 'tutar') {
                valA = Number(valA); valB = Number(valB);
            }
            if (siralama.kolon === 'tarih') {
                return siralama.yon === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
            }
            if (valA < valB) return siralama.yon === 'asc' ? -1 : 1;
            if (valA > valB) return siralama.yon === 'asc' ? 1 : -1;
            return 0;
        });
    }
    veriler.forEach((veri, i) => {
        tabloyaSatirEkle(veri, veri._i);
        toplam += Number(veri.tutar);
    });
    toplamTutarSpan.textContent = `Toplam: ${toplam.toLocaleString('tr-TR', {minimumFractionDigits:2, maximumFractionDigits:2})} ₺`;
    grafikGuncelle();
}

raporForm.addEventListener('submit', function(e) {
    e.preventDefault();
    const veri = formVeriAl();
    if (!formValidasyon(veri)) return;
    raporVerileri.push(veri);
    tabloyuGuncelle();
    raporForm.reset();
    // Kategori diğer ise kutucuğu gizle
    digerMaddeDiv.style.display = 'none';
});

exportExcelBtn.addEventListener('click', function() {
    if (raporVerileri.length === 0) {
        alert('Tabloda dışa aktarılacak veri yok.');
        return;
    }
    const ws = XLSX.utils.json_to_sheet(raporVerileri.map(v => ({
        'İsim': v.isim,
        'Tarih': v.tarih,
        'Kategori': v.kategori,
        'Tutar (₺)': Number(v.tutar).toFixed(2)
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Rapor');
    XLSX.writeFile(wb, 'rapor.xlsx');
});

exportCSVBtn.addEventListener('click', function() {
    if (raporVerileri.length === 0) {
        alert('Tabloda dışa aktarılacak veri yok.');
        return;
    }
    const csv = Papa.unparse(raporVerileri.map(v => ({
        'İsim': v.isim,
        'Tarih': v.tarih,
        'Kategori': v.kategori,
        'Tutar (₺)': Number(v.tutar).toFixed(2)
    })));
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'rapor.csv';
    link.click();
}); 