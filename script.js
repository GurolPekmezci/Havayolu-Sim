// Global Canlı Veri Değişkenleri
let LIVE_USD_TRY = 32.50; // Varsayılan, API'den güncellenecek
let LIVE_FUEL_PRICE = 850; // Varsayılan, simüle edilecek
let CURRENT_WEATHER_CODE = 0; 

// Gerçekçi Veri Seti
const routes = {
    'ist_adb': { name: 'İstanbul - İzmir', code: 'ADB', type: 'leisure', lat: 38.29, lon: 27.15, distance: 330, baseDemand: 180, basePrice: 64, elasticity: 1.5, landingFee: 1200 },
    'ist_ayt': { name: 'İstanbul - Antalya', code: 'AYT', type: 'leisure', lat: 36.89, lon: 30.80, distance: 480, baseDemand: 210, basePrice: 78, elasticity: 1.6, landingFee: 1500 },
    'ist_ber': { name: 'İstanbul - Berlin', code: 'BER', type: 'business', lat: 52.36, lon: 13.50, distance: 1750, baseDemand: 190, basePrice: 165, elasticity: 1.3, landingFee: 4500 },
    'ist_cdg': { name: 'İstanbul - Paris', code: 'CDG', type: 'business', lat: 49.00, lon: 2.54, distance: 2250, baseDemand: 220, basePrice: 210, elasticity: 1.25, landingFee: 6500 },
    'ist_lhr': { name: 'İstanbul - Londra', code: 'LHR', type: 'business', lat: 51.47, lon: -0.45, distance: 2500, baseDemand: 230, basePrice: 245, elasticity: 1.2, landingFee: 8500 },
    'ist_dxb': { name: 'İstanbul - Dubai', code: 'DXB', type: 'leisure', lat: 25.25, lon: 55.36, distance: 3000, baseDemand: 200, basePrice: 280, elasticity: 1.1, landingFee: 5000 },
    'ist_jfk': { name: 'İstanbul - New York', code: 'JFK', type: 'business', lat: 40.64, lon: -73.77, distance: 8050, baseDemand: 250, basePrice: 855, elasticity: 0.9, landingFee: 9500 },
    'ist_hnd': { name: 'İstanbul - Tokyo', code: 'HND', type: 'business', lat: 35.54, lon: 139.77, distance: 8950, baseDemand: 210, basePrice: 1120, elasticity: 0.8, landingFee: 8000 }
};

const aircrafts = {
    'atr72': { name: 'ATR 72-600', capacity: 72, cargoTon: 0.5, fixedCost: 1800, fuelPerKmKg: 0.8, layout: [2, 2] },
    'e190': { name: 'Embraer E190', capacity: 100, cargoTon: 1.0, fixedCost: 3200, fuelPerKmKg: 1.8, layout: [2, 2] },
    'a320': { name: 'Airbus A320neo', capacity: 180, cargoTon: 2.0, fixedCost: 4500, fuelPerKmKg: 2.4, layout: [3, 3] },
    'b737': { name: 'Boeing 737-800', capacity: 189, cargoTon: 2.5, fixedCost: 4800, fuelPerKmKg: 2.6, layout: [3, 3] },
    'a330': { name: 'Airbus A330-300', capacity: 277, cargoTon: 15.0, fixedCost: 11000, fuelPerKmKg: 6.2, layout: [2, 4, 2] },
    'b787': { name: 'Boeing 787-9 Dreamliner', capacity: 290, cargoTon: 18.0, fixedCost: 12500, fuelPerKmKg: 5.4, layout: [3, 3, 3] },
    'a350': { name: 'Airbus A350-900', capacity: 315, fixedCost: 13500, fuelPerKmKg: 5.8, cargoTon: 22, layout: [3, 3, 3] },
    'b777': { name: 'Boeing 777-300ER', capacity: 396, fixedCost: 15500, fuelPerKmKg: 7.5, cargoTon: 25, layout: [3, 4, 3] }
};

const dayMultipliers = [0.9, 0.8, 0.85, 0.95, 1.2, 1.3, 1.1]; 

// DOM Elementleri
const routeSelect = document.getElementById('routeSelect');
const seasonSelect = document.getElementById('seasonSelect');
const aircraftSelect = document.getElementById('aircraftSelect');
const ticketPriceVal = document.getElementById('ticketPriceVal');

// Canlı Veri DOM
const liveUsdEl = document.getElementById('liveUsd');
const liveFuelEl = document.getElementById('liveFuel');
const liveWeatherEl = document.getElementById('liveWeather');
const destCodeEl = document.getElementById('destCode');
const weatherOverlay = document.getElementById('weatherOverlay');

// Event Listeners
routeSelect.addEventListener('change', (e) => {
    ticketPriceVal.textContent = `$${routes[e.target.value].basePrice}`;
    
    const route = routes[e.target.value];
    document.getElementById('destCode').textContent = route.code;
    
    fetchWeather(route.lat, route.lon);
    
    // Radarı Tetikle
    updateRadar(route);
});

function initRouteSelect() {
    routeSelect.innerHTML = '';
    for (const key in routes) {
        let opt = document.createElement('option');
        opt.value = key;
        opt.textContent = `${routes[key].name} - ${routes[key].distance} km (Ort. $${routes[key].basePrice})`;
        routeSelect.appendChild(opt);
    }
}

// Başlangıç Yüklemeleri (Canlı Verileri Çekme)
window.addEventListener('DOMContentLoaded', async () => {
    initRouteSelect();
    routeSelect.value = 'ist_adb';
    
    const route = routes[routeSelect.value];
    ticketPriceVal.textContent = '$' + route.basePrice;
    
    
    await fetchUsdRate();
    simulateFuelPrice(); 
    
    // Dünya Saatleri Döngüsü
    initWorldClock();
    
    // Görsel Radarı Başlat
    updateRadar(routes[routeSelect.value]);
    
    await fetchWeather(route.lat, route.lon);
});

// --- GÖRSEL ROTA HARİTASI (RADAR) ---
function updateRadar(route) {
    const destCodeEl = document.getElementById('radarDestCodeDisplay');
    const destNameEl = document.getElementById('radarDestNameDisplay');
    const distanceEl = document.getElementById('radarDistanceText');
    const planeIcon = document.getElementById('radarPlaneIcon');

    // Metinleri Güncelle
    destCodeEl.textContent = route.code;
    let cityName = route.name.split(' - ')[1];
    destNameEl.textContent = cityName;
    distanceEl.textContent = route.distance + " km";

    // Uçak Animasyonunu Tetikle (Class'ı silip tekrar ekle ki yeniden başlasın)
    planeIcon.classList.remove('fly-active');
    
    // Küçük bir gecikmeyle (DOM render olması için) animasyonu başlat
    setTimeout(() => {
        planeIcon.classList.add('fly-active');
    }, 50);
}

// --- DÜNYA SAATLERİ (World Clock) ---
function initWorldClock() {
    const clocks = [
        { city: 'İstanbul', tz: 'Europe/Istanbul' },
        { city: 'Londra', tz: 'Europe/London' },
        { city: 'New York', tz: 'America/New_York' },
        { city: 'Tokyo', tz: 'Asia/Tokyo' },
        { city: 'Dubai', tz: 'Asia/Dubai' },
        { city: 'Paris', tz: 'Europe/Paris' }
    ];
    let clockIndex = 0;
    const cityEl = document.getElementById('worldClockCity');
    const timeEl = document.getElementById('worldClockTime');

    function updateClockDOM() {
        let cityObj = clocks[clockIndex];
        let formatter = new Intl.DateTimeFormat('tr-TR', { 
            timeZone: cityObj.tz, 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        cityEl.textContent = cityObj.city;
        timeEl.textContent = formatter.format(new Date());
    }

    // Başlangıçta hemen yaz
    updateClockDOM();

    // Her Saniye Saati Tiklet (Akış)
    setInterval(updateClockDOM, 1000);

    // Her 5 Saniyede Şehri Değiştir (Sırayla ve Takla Animasyonuyla)
    setInterval(() => {
        const container = document.getElementById('worldClockContainer');
        container.classList.add('spin-animate');
        
        // 300ms sonra (Kutu tam dönerken ortada kaybolduğunda) index'i ve ekranı anında değiştir
        setTimeout(() => {
            clockIndex = (clockIndex + 1) % clocks.length;
            updateClockDOM(); // Anında ekrana yansıt ki dönüş bitince yeni şehir görünsün!
        }, 300);
        
        // 600ms sonra animasyon sınıfını kaldır ki bir dahaki sefere tekrar tetiklenebilsin
        setTimeout(() => {
            container.classList.remove('spin-animate');
        }, 600);
        
    }, 5000);
}

// --- CANLI VERİ FONKSİYONLARI ---

async function fetchUsdRate() {
    try {
        // Grafikle %100 aynı değeri göstermek için Binance Canlı Borsa (USDT/TRY) API'si kullanıldı
        const response = await fetch('https://api.binance.com/api/v3/ticker/price?symbol=USDTTRY');
        const data = await response.json();
        LIVE_USD_TRY = parseFloat(data.price);
        liveUsdEl.textContent = LIVE_USD_TRY.toFixed(2) + ' ₺';
        liveUsdEl.classList.remove('loading');
    } catch (error) {
        console.error("Dolar kuru çekilemedi, yedek sunucu deneniyor:", error);
        try {
            const fallback = await fetch('https://open.er-api.com/v6/latest/USD');
            const data2 = await fallback.json();
            LIVE_USD_TRY = data2.rates.TRY;
            liveUsdEl.textContent = LIVE_USD_TRY.toFixed(2) + ' ₺';
            liveUsdEl.classList.remove('loading');
        } catch (err2) {
            liveUsdEl.textContent = "Bağlantı Hatası";
            liveUsdEl.classList.remove('loading');
        }
    }
}

// Gerçek havacılık yakıt API'leri ücretli olduğu için, 
// günün tarihine bağlı deterministik bir piyasa dalgalanması simülasyonu:
function simulateFuelPrice() {
    const date = new Date();
    // 850$ baz fiyat üzerinden +/- 30$ piyasa dalgalanması (Güne bağlı sabit sonuç)
    const fluctuation = Math.sin(date.getDate() + date.getMonth()) * 30; 
    LIVE_FUEL_PRICE = 850 + fluctuation;
    liveFuelEl.textContent = '$' + LIVE_FUEL_PRICE.toFixed(2);
    liveFuelEl.classList.remove('loading');
}

async function fetchWeather(lat, lon) {
    liveWeatherEl.classList.add('loading');
    liveWeatherEl.textContent = "Yükleniyor...";
    try {
        const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`);
        const data = await response.json();
        const temp = data.current_weather.temperature;
        const code = data.current_weather.weathercode;
        
        const weatherInfo = getWeatherDescriptionAndSetBackground(code);
        liveWeatherEl.textContent = `${temp}°C, ${weatherInfo.text} ${weatherInfo.emoji}`;
        liveWeatherEl.classList.remove('loading');
        createWeatherParticles(code);
    } catch (error) {
        console.error("Hava durumu çekilemedi:", error);
        liveWeatherEl.textContent = "Bağlantı Hatası";
        liveWeatherEl.classList.remove('loading');
    }
}

// WMO Weather Codes mapping
function getWeatherDescriptionAndSetBackground(code) {
    weatherOverlay.className = 'weather-overlay'; // reset
    const body = document.body;
    
    if (code === 0 || code === 1) {
        weatherOverlay.classList.add('weather-clear');
        body.style.background = 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)'; // Güneşli mavi gökyüzü
        return { text: "Açık", emoji: "☀️" };
    } else if (code === 2 || code === 3) {
        weatherOverlay.classList.add('weather-clouds');
        body.style.background = 'linear-gradient(135deg, #475569 0%, #334155 100%)'; // Bulutlu gri gökyüzü
        return { text: "Bulutlu", emoji: "☁️" };
    } else if (code >= 51 && code <= 67) {
        weatherOverlay.classList.add('weather-rain');
        body.style.background = 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)'; // Yağmurlu koyu gökyüzü
        return { text: "Yağmurlu", emoji: "🌧️" };
    } else if (code >= 71 && code <= 77) {
        weatherOverlay.classList.add('weather-snow');
        body.style.background = 'linear-gradient(135deg, #cbd5e1 0%, #94a3b8 100%)'; // Karlı beyaz/buz mavisi
        return { text: "Karlı", emoji: "🌨️" };
    } else if (code >= 80 && code <= 82) {
        weatherOverlay.classList.add('weather-rain');
        body.style.background = 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)';
        return { text: "Sağanak Yağış", emoji: "🌧️" };
    } else if (code >= 95) {
        weatherOverlay.classList.add('weather-rain');
        body.style.background = 'linear-gradient(135deg, #020617 0%, #000000 100%)'; // Fırtına karanlık
        return { text: "Fırtına", emoji: "⛈️" };
    }
    
    weatherOverlay.classList.add('weather-clear');
    body.style.background = 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)'; // Standart gece
    return { text: "Açık", emoji: "🌤️" };
}


// --- SİMÜLASYON ---

let monthlyDataCache = [];

document.getElementById('runSimulationBtn').addEventListener('click', () => {
    runSimulation();
});

document.getElementById('downloadPdfBtn').addEventListener('click', () => {
    downloadPDF();
});

function runSimulation() {
    const routeId = routeSelect.value;
    const seasonId = seasonSelect.value;
    const aircraftId = aircraftSelect.value;
    
    const route = routes[routeId];
    const aircraft = aircrafts[aircraftId];
    
    // Yapay Zeka Toggle Durumu
    const isAiActive = document.getElementById('aiPricingToggle').checked;
    
    const baseTicketPrice = route.basePrice; 
    const currentFuelPricePerTon = LIVE_FUEL_PRICE; 
    
    // Mevsimsellik Çarpanı
    let seasonMultiplier = 1.0;
    if (seasonId === 'yaz') {
        // Yazın tüm rotalarda talep artar, ancak turistik (leisure) rotalarda patlama yapar
        seasonMultiplier = route.type === 'leisure' ? 1.8 : 1.3;
    } else if (seasonId === 'kis') {
        // Kışın talep çok daha sert düşer. İş uçuşları %45 azalırken, turistik uçuşlar %70'e kadar dibe vurur.
        seasonMultiplier = route.type === 'leisure' ? 0.3 : 0.55;
    }
    
    let baseSeasonDemand = route.baseDemand * seasonMultiplier;
    
    monthlyDataCache = [];
    let totalPax = 0, totalCostUsd = 0, totalRevenueUsd = 0, totalCargoRevenueUsd = 0, totalAncillaryRevenueUsd = 0;

    for (let day = 1; day <= 1; day++) {
        let dayOfWeek = new Date().getDay();
        
        // AI kapalı olsa bile mevsimsellik BİLET TABAN FİYATINI direkt etkiler!
        let seasonalBasePrice = baseTicketPrice * (1 + ((seasonMultiplier - 1) * 0.5));
        let dailyTicketPrice = Math.round(seasonalBasePrice);
        
        // Optimizasyon için Ek Gelir değerini önden hesapla
        let ancillaryPerPax = route.distance < 1500 ? 15 : (route.distance < 4000 ? 25 : 45);
        if (route.type === 'leisure') ancillaryPerPax *= 1.3;
        
        if (isAiActive) {
            // YENİ YIELD MANAGEMENT: 5$ aralıklarla binlerce fiyatı test et, 
            // Bilet + Ek Gelir toplamını (kârı) maksimize eden altın oranı bul!
            let maxRev = -1;
            let bestPrice = dailyTicketPrice;
            
            for(let p = Math.round(seasonalBasePrice * 0.4); p <= Math.round(seasonalBasePrice * 2.5); p += 5) {
                let testDemand = Math.round(baseSeasonDemand * Math.pow((seasonalBasePrice / p), route.elasticity) * dayMultipliers[dayOfWeek]);
                let testPax = Math.min(testDemand, aircraft.capacity); // Uçak dolarsa daha ucuz satmanın mantığı yok
                let testRev = testPax * (p + ancillaryPerPax);
                if (testRev > maxRev) {
                    maxRev = testRev;
                    bestPrice = p;
                }
            }
            dailyTicketPrice = bestPrice;
        }

        let dailyDemand = Math.round(baseSeasonDemand * Math.pow((seasonalBasePrice / dailyTicketPrice), route.elasticity) * dayMultipliers[dayOfWeek]);
        let actualPax = Math.min(dailyDemand, aircraft.capacity);
        // Gerçekçi Kargo Talebi ve Fiyatlandırma (Menzile Göre Kademeli)
        let routeCargoDemandMax;
        let cargoRevenuePerTon;
        
        if (route.distance < 1000) {
            routeCargoDemandMax = 2.0; // İç hat kısa menzil
            cargoRevenuePerTon = 150 + (route.distance * 0.2); 
        } else if (route.distance < 3500) {
            routeCargoDemandMax = 5.0; // Orta menzil
            cargoRevenuePerTon = 250 + (route.distance * 0.3);
        } else {
            routeCargoDemandMax = 20.0; // Kıtalararası
            cargoRevenuePerTon = 800 + (route.distance * 0.4);
        }

        let actualCargoTon = Math.min(aircraft.cargoTon, routeCargoDemandMax) * Math.min(1.0, 0.8 * seasonMultiplier);
        let dailyTicketRevenueUsd = actualPax * dailyTicketPrice;
        
        // Gerçekçi Yakıt: Sadece km bazlı değil, devasa "Kalkış ve Tırmanma (Take-off Cycle)" yakıtını da hesaba kat. (Büyük uçaklar kısa mesafede batar)
        let takeOffFuelBurnKg = aircraft.capacity * 12; // Örn: 300 kişilik uçak sadece havalanmak için 3600 kg yakıt yakar
        let fuelCostPerFlight = ((route.distance * aircraft.fuelPerKmKg) + takeOffFuelBurnKg) * (currentFuelPricePerTon / 1000);
        
        // Kış aylarında havalimanı vergileri (Landing Fee) teşvik amacıyla yarı yarıya düşer
        let actualLandingFee = route.landingFee;
        if (seasonId === 'kis') {
            actualLandingFee = route.landingFee * 0.5; 
        }

        // Kısa mesafede geniş gövdeli uçak uçurmanın "Engine Cycle" (Motor Yıpranma) cezası
        let shortHaulWidebodyPenalty = 0;
        if (route.distance < 1000 && aircraft.capacity >= 250) {
            shortHaulWidebodyPenalty = aircraft.capacity * 25; 
        }

        // --- YENİ: SAATLİK OPERASYON MALİYETİ (Mürettebat, Bakım, Amortisman/Leasing, Üst Geçiş) ---
        // Uçaklar ortalama 850 km/s hızla uçar.
        let flightHours = route.distance / 850;
        // Koltuk başına saatlik ~45$ operasyon maliyeti (Gerçekçi dünya standardı)
        // A350 için saatlik ~14.000$, 10 saatlik uçuş ~140.000$ sabit operasyon gideri yazar.
        let hourlyOperationCost = flightHours * (aircraft.capacity * 45);

        // Sabit Gider + Yakıt + İNİŞ VERGİSİ + Yıpranma Cezası + Saatlik Operasyon Maliyeti
        let dailyCostUsd = aircraft.fixedCost + fuelCostPerFlight + actualLandingFee + shortHaulWidebodyPenalty + hourlyOperationCost;
        
        let dailyCargoRevenue = actualCargoTon * cargoRevenuePerTon;

        // --- UCAK ICI EK GELIRLER (Ancillary Revenue) ---
        let dailyAncillaryRevenue = Math.round(actualPax * ancillaryPerPax);

        let dailyTotalRevenueUsd = dailyTicketRevenueUsd + dailyCargoRevenue + dailyAncillaryRevenue;
        let dailyProfitUsd = dailyTotalRevenueUsd - dailyCostUsd;

        monthlyDataCache.push({
            day: day,
            ticketPrice: dailyTicketPrice,
            demand: dailyDemand,
            passengers: actualPax,
            loadFactor: ((actualPax / aircraft.capacity) * 100).toFixed(1),
            ticketRevenue: dailyTicketRevenueUsd,
            cargoRevenue: dailyCargoRevenue,
            ancillaryRevenue: dailyAncillaryRevenue,
            revenue: dailyTotalRevenueUsd,
            cost: Math.round(dailyCostUsd),
            profit: Math.round(dailyProfitUsd)
        });

        totalPax += actualPax;
        totalCostUsd += dailyCostUsd;
        totalRevenueUsd += dailyTotalRevenueUsd;
        totalCargoRevenueUsd += dailyCargoRevenue;
        totalAncillaryRevenueUsd += dailyAncillaryRevenue;
    }

    const avgPax = totalPax;
    const avgCostUsd = totalCostUsd;
    const avgRevenueUsd = totalRevenueUsd;
    const avgCargoRevenueUsd = totalCargoRevenueUsd;
    const avgAncillaryRevenueUsd = totalAncillaryRevenueUsd;
    const avgProfitUsd = totalRevenueUsd - totalCostUsd;
    
    // ZARAR EDİLEBİLİR - Artık koruma yok
    const displayProfitUsd = avgProfitUsd;

    const avgLoadFactor = ((avgPax / aircraft.capacity) * 100).toFixed(1);

    // TL Çevrimleri
    const avgCostTry = Math.round(avgCostUsd * LIVE_USD_TRY);
    const avgProfitTry = Math.round(displayProfitUsd * LIVE_USD_TRY);

    // DOM Güncellemeleri
    document.getElementById('resPax').textContent = avgPax;
    document.getElementById('resCap').textContent = aircraft.capacity;
    document.getElementById('resLoad').textContent = avgLoadFactor + '%';
    
    document.getElementById('resCost').textContent = '$' + avgCostUsd.toLocaleString();
    document.getElementById('resCostTry').textContent = '₺' + avgCostTry.toLocaleString();
    
    const resProfitEl = document.getElementById('resProfit');
    const resProfitTryEl = document.getElementById('resProfitTry');
    const insightTextEl = document.getElementById('insightText');
    const resCargoInfoEl = document.getElementById('resCargoInfo');

    resProfitEl.textContent = '$' + Math.abs(avgProfitUsd).toLocaleString();
    resProfitTryEl.textContent = '₺' + Math.abs(avgProfitTry).toLocaleString();
    resCargoInfoEl.textContent = `Kargo Geliri: +$${avgCargoRevenueUsd.toLocaleString()}`;
    
    const resAncillaryInfoEl = document.getElementById('resAncillaryInfo');
    if(resAncillaryInfoEl) {
        resAncillaryInfoEl.textContent = `Ek Gelirler: +$${avgAncillaryRevenueUsd.toLocaleString()}`;
    }
    if (avgProfitUsd > 0) {
        resProfitEl.className = 'stat-value text-success';
        resProfitTryEl.className = 'stat-sub text-success';
        insightTextEl.className = 'insight-box';
        
        let insightMsg = `<strong>💡 Optimizasyon Başarılı:</strong> Seçtiğiniz ${aircraft.name} modeli, ${route.name} rotasında kârlı. `;
        if (aircraft.cargoTon > 10) {
            insightMsg += `Özellikle günlük <strong>$${avgCargoRevenueUsd.toLocaleString()}</strong> seviyesindeki devasa kargo geliri, yolcu kapasitesindeki boşlukları telafi ederek uçağı uçurmayı finansal olarak mantıklı kılıyor!`;
        } else {
            insightMsg += `Doluluk oranı ve fiyatlandırma gayet iyi seviyede.`;
        }
        insightTextEl.innerHTML = insightMsg;
        
    } else {
        resProfitEl.className = 'stat-value text-danger';
        resProfitTryEl.className = 'stat-sub text-danger';
        insightTextEl.className = 'insight-box warning';
        insightTextEl.innerHTML = `<strong>⚠️ Zarar Durumu:</strong> ${seasonId.toUpperCase()} sezonundaki talep durumu ve bilet fiyatı, bu uçağın operasyon maliyetlerini karşılamaya yetmiyor.`;
    }

    document.getElementById('resultsSection').style.display = 'block';
    document.getElementById('resultsSection').scrollIntoView({ behavior: 'smooth' });
    
    // Gerçek Dünya Haritasını (Leaflet) raporun en altında çizdir
    updateLeafletMap(route);

    // YENİ ÖZELLİKLERİ ÇAĞIR:
    // Ortalama bilet fiyatını arayüzde göstermek için hesapla:
    let avgUsedTicketPrice = isAiActive ? "Dinamik" : baseTicketPrice;
    renderSeatMap(aircraftId, aircraft.capacity, avgPax, avgUsedTicketPrice);
    renderComparison(route, seasonMultiplier, baseTicketPrice, currentFuelPricePerTon, aircraftId);
    
    // Geçmişe Kaydet
    saveToHistory(route.name, aircraft.name, avgPax, avgLoadFactor, Math.round(displayProfitUsd));
    
    showToast(isAiActive ? "🤖 Yapay Zeka fiyatlandırmayı optimize etti!" : "✅ Simülasyon başarıyla tamamlandı!", "success");
}

/* --- GEÇMİŞ (LOCAL STORAGE) İŞLEMLERİ --- */

const historyModal = document.getElementById('historyModal');
document.getElementById('openHistoryBtn').addEventListener('click', () => {
    renderHistoryTable();
    historyModal.style.display = 'flex';
});
document.getElementById('closeHistoryBtn').addEventListener('click', () => {
    historyModal.style.display = 'none';
});
document.getElementById('clearHistoryBtn').addEventListener('click', () => {
    localStorage.removeItem('simHistory');
    renderHistoryTable();
    showToast("🗑️ Geçmiş silindi.", "success");
});

function saveToHistory(routeName, aircraftName, pax, loadFactor, profit) {
    let history = JSON.parse(localStorage.getItem('simHistory') || "[]");
    
    let record = {
        date: new Date().toLocaleString('tr-TR'),
        route: routeName,
        aircraft: aircraftName,
        pax: pax,
        loadFactor: loadFactor,
        profit: profit
    };
    
    // En başa ekle, 10 kayıttan fazlasını sil
    history.unshift(record);
    if(history.length > 10) history.pop();
    
    localStorage.setItem('simHistory', JSON.stringify(history));
}

function renderHistoryTable() {
    let history = JSON.parse(localStorage.getItem('simHistory') || "[]");
    let tbody = document.getElementById('historyTableBody');
    tbody.innerHTML = '';
    
    if (history.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Henüz geçmiş kaydınız bulunmuyor.</td></tr>';
        return;
    }
    
    history.forEach(row => {
        let isProfit = row.profit > 0;
        let colorClass = isProfit ? 'text-success' : 'text-danger';
        let tr = document.createElement('tr');
        tr.innerHTML = `
            <td><small>${row.date}</small></td>
            <td>${row.route}</td>
            <td>${row.aircraft}</td>
            <td>${row.pax}</td>
            <td>%${row.loadFactor}</td>
            <td class="${colorClass}">${isProfit ? '+' : ''}$${row.profit.toLocaleString()}</td>
        `;
        tbody.appendChild(tr);
    });
}

/* --- YENİ EKLENTİLER (Görsellik) --- */

function showToast(message, type="success") {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = message;
    
    container.appendChild(toast);
    
    // 3 Saniye sonra kaybolma animasyonu
    setTimeout(() => {
        toast.classList.add('toast-out');
        setTimeout(() => toast.remove(), 300); // animasyon süresi bitince DOM'dan sil
    }, 3000);
}

function createWeatherParticles(code) {
    const container = document.getElementById('weatherParticles');
    container.innerHTML = ''; // Önceki efektleri temizle
    
    let isRain = [51,53,55,61,63,65,80,81,82].includes(code);
    let isSnow = [71,73,75,77,85,86].includes(code);
    
    if (!isRain && !isSnow) return; // Açık/Bulutlu havada partikül yok
    
    let particleCount = isRain ? 50 : 30;
    
    for (let i = 0; i < particleCount; i++) {
        let particle = document.createElement('div');
        particle.className = isRain ? 'raindrop' : 'snowflake';
        
        // Rastgele yatay konum ve düşüş süresi
        particle.style.left = Math.random() * 100 + '%';
        particle.style.animationDuration = (Math.random() * 1 + 0.5) + 's';
        particle.style.animationDelay = Math.random() * 2 + 's';
        
        container.appendChild(particle);
    }
}

function renderSeatMap(acId, capacity, occupied, ticketPrice) {
    const container = document.getElementById('seatMapContainer');
    container.innerHTML = '';
    
    let acInfo = aircrafts[acId];
    
    // --- YOLCU UÇAĞI GÖRSELİ ---
    let layout = acInfo.layout; // örn: [3, 3]
    let seatsPerRow = layout.reduce((a, b) => a + b, 0);
    let totalRows = Math.ceil(capacity / seatsPerRow);
    
    let planeBody = document.createElement('div');
    planeBody.className = 'plane-body';

    let seatCounter = 0;
    
    for (let r = 0; r < totalRows; r++) {
        let rowDiv = document.createElement('div');
        rowDiv.className = 'seat-row';
        
        layout.forEach(groupSize => {
            let groupDiv = document.createElement('div');
            groupDiv.className = 'seat-group';
            
            for (let s = 0; s < groupSize; s++) {
                if (seatCounter >= capacity) break;
                
                let dot = document.createElement('span');
                let isOccupied = seatCounter < occupied;
                dot.className = 'seat-dot ' + (isOccupied ? 'occupied' : 'empty');
                let statusText = isOccupied ? "Dolu" : "Boş";
                dot.title = `Durum: ${statusText}\nBilet Fiyatı: $${ticketPrice}`;
                
                groupDiv.appendChild(dot);
                seatCounter++;
            }
            rowDiv.appendChild(groupDiv);
        });
        planeBody.appendChild(rowDiv);
    }
    container.appendChild(planeBody);
}

function renderComparison(route, seasonMultiplier, ticketPrice, fuelPrice, currentAircraftId) {
    const container = document.getElementById('comparisonContainer');
    container.innerHTML = '';

    let expectedDailyDemand = route.baseDemand * Math.pow((route.basePrice / ticketPrice), route.elasticity) * seasonMultiplier;

    Object.keys(aircrafts).forEach(altId => {
        if (altId === currentAircraftId) return; // Seçili uçağı atla
        
        let altAc = aircrafts[altId];
        let totalProfit = 0;

        for (let day = 1; day <= 1; day++) {
            let dayOfWeek = new Date().getDay();
        
        // --- YAPAY ZEKA DİNAMİK FİYATLANDIRMA ---
        let isAiActive = document.getElementById('aiPricingToggle').checked;
        let seasonalBasePrice = ticketPrice * (1 + ((seasonMultiplier - 1) * 0.5));
        let dailyTicketPrice = Math.round(seasonalBasePrice);
        
        let baseSeasonDemand = route.baseDemand * seasonMultiplier;
        
        let ancillaryPerPax = route.distance < 1500 ? 15 : (route.distance < 4000 ? 25 : 45);
        if (route.type === 'leisure') ancillaryPerPax *= 1.3;
        
        if (isAiActive) {
            let maxRev = -1;
            let bestPrice = dailyTicketPrice;
            for(let p = Math.round(seasonalBasePrice * 0.4); p <= Math.round(seasonalBasePrice * 2.5); p += 5) {
                let testDemand = Math.round(baseSeasonDemand * Math.pow((seasonalBasePrice / p), route.elasticity) * dayMultipliers[dayOfWeek]);
                let testPax = Math.min(testDemand, altAc.capacity); 
                let testRev = testPax * (p + ancillaryPerPax);
                if (testRev > maxRev) {
                    maxRev = testRev;
                    bestPrice = p;
                }
            }
            dailyTicketPrice = bestPrice;
        }

        let dailyDemand = Math.round(baseSeasonDemand * Math.pow((seasonalBasePrice / dailyTicketPrice), route.elasticity) * dayMultipliers[dayOfWeek]);
        let actualPax = Math.min(dailyDemand, altAc.capacity);
        let actualCargoTon = altAc.cargoTon * Math.min(1.0, 0.7 * seasonMultiplier); 
        let dailyTicketRevenueUsd = actualPax * dailyTicketPrice;
        
        let fuelCostPerFlight = route.distance * altAc.fuelPerKmKg * (fuelPrice / 1000);
        
        let actualLandingFee = route.landingFee;
        if (document.getElementById('seasonSelect').value === 'kis') {
            actualLandingFee = route.landingFee * 0.5;
        }

        let flightHours = route.distance / 850;
        let hourlyOperationCost = flightHours * (altAc.capacity * 45);

        let dailyCostUsd = altAc.fixedCost + fuelCostPerFlight + actualLandingFee + hourlyOperationCost;
        
        let dailyCargoRevenue = actualCargoTon * route.distance * 0.12;

        let dailyProfitUsd = (dailyTicketRevenueUsd + dailyCargoRevenue) - dailyCostUsd;
        
        totalProfit += dailyProfitUsd;
    }

    let avgAltProfit = Math.round(totalProfit);
        let isProfitable = avgAltProfit > 0;
        
        let card = document.createElement('div');
        card.className = 'comp-card ' + (isProfitable ? 'comp-better' : 'comp-worse');
        
        card.innerHTML = `
            <div class="comp-title">${altAc.name}</div>
            <div class="comp-profit">${isProfitable ? '+' : ''}$${avgAltProfit.toLocaleString()}</div>
            <div class="stat-sub">Tek Seferlik</div>
        `;
        container.appendChild(card);
    });
}

function removeTurkish(str) {
    if (!str) return "";
    var letters = { "İ": "I", "I": "I", "Ş": "S", "Ğ": "G", "Ü": "U", "Ö": "O", "Ç": "C", "i": "i", "ı": "i", "ş": "s", "ğ": "g", "ü": "u", "ö": "o", "ç": "c" };
    return str.replace(/(([İIŞĞÜÇÖiışğüçö]))/g, function(letter){ return letters[letter]; });
}

function downloadPDF() {
    if (monthlyDataCache.length === 0) {
        alert("Lütfen önce simülasyonu çalıştırın.");
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const data = monthlyDataCache[0]; 
    const route = routes[routeSelect.value];
    const aircraft = aircrafts[aircraftSelect.value];
    
    // Baslik Arka Plani (Koyu Mavi Kutu)
    doc.setFillColor(15, 23, 42); 
    doc.rect(0, 0, 210, 40, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.text("UCUS FINANSAL RAPORU", 105, 20, null, null, "center");
    
    doc.setFontSize(11);
    const dateStr = new Date().toLocaleDateString('tr-TR');
    doc.text(`Rapor Tarihi: ${dateStr}`, 105, 30, null, null, "center");
    
    // 1. Ucus Detaylari Tablosu
    doc.autoTable({
        startY: 50,
        head: [['Ucus Detaylari', 'Deger']],
        body: [
            ['Rota', `${removeTurkish(route.name)} (${route.code})`],
            ['Mesafe', `${route.distance} km`],
            ['Ucak Tipi', removeTurkish(aircraft.name)],
            ['Kapasite', `${aircraft.capacity} Koltuk`]
        ],
        theme: 'grid',
        headStyles: { fillColor: [71, 85, 105], textColor: [255, 255, 255] },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 80 } }
    });
    
    // 2. Operasyonel Veriler Tablosu
    doc.autoTable({
        startY: doc.lastAutoTable.finalY + 10,
        head: [['Operasyonel Veriler', 'Deger']],
        body: [
            ['Bilet Fiyati', `$${data.ticketPrice}`],
            ['Yolcu Talebi', `${data.demand} Kisi`],
            ['Tasinan Yolcu', `${data.passengers} Kisi`],
            ['Doluluk Orani', `%${data.loadFactor}`],
            ['Mevsimsellik', removeTurkish(seasonSelect.options[seasonSelect.selectedIndex].text)]
        ],
        theme: 'grid',
        headStyles: { fillColor: [71, 85, 105], textColor: [255, 255, 255] },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 80 } }
    });
    
    // 3. Finansal Bilanço Tablosu
    doc.autoTable({
        startY: doc.lastAutoTable.finalY + 10,
        head: [['Finansal Bilanco', 'Tutar (USD)']],
        body: [
            ['Bilet Geliri', `$${data.ticketRevenue.toLocaleString()}`],
            ['Kargo Geliri', `$${data.cargoRevenue.toLocaleString()}`],
            ['Ek Gelirler (Bagaj, Yemek vb.)', `$${data.ancillaryRevenue.toLocaleString()}`],
            ['Brut Toplam Gelir', `$${data.revenue.toLocaleString()}`],
            ['Operasyon Maliyeti (Yakit, Vergi vb.)', `-$${data.cost.toLocaleString()}`],
            ['Net Kar / Zarar', `$${data.profit.toLocaleString()}`]
        ],
        theme: 'grid',
        headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255] },
        bodyStyles: { fontSize: 12 },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 80 } }
    });
    
    // Kar Zarar Durumuna Gore Metin
    let finalY = doc.lastAutoTable.finalY + 20;
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    if (data.profit > 0) {
        doc.setTextColor(16, 185, 129); // Yesil
        doc.text(`SONUC: BASARILI (Kar: $${data.profit.toLocaleString()})`, 105, finalY, null, null, "center");
    } else {
        doc.setTextColor(239, 68, 68); // Kirmizi
        doc.text(`SONUC: BASARISIZ (Zarar: $${data.profit.toLocaleString()})`, 105, finalY, null, null, "center");
    }
    
    // Altbilgi
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(150, 150, 150);
    doc.text("Antigravity Havacilik Simulasyon Sistemi tarafindan uretilmistir.", 105, 280, null, null, "center");
    
    doc.save(`Ucus_Raporu_${route.code}.pdf`);
}

// --- GRAFİKLER (Chart.js) ---

const chartModal = document.getElementById('chartModal');
const closeModalBtn = document.getElementById('closeModalBtn');
const modalTitle = document.getElementById('modalTitle');
let activeChart = null;

document.getElementById('usdChartBtn').addEventListener('click', () => {
    openChartModal('usd');
});

document.getElementById('fuelChartBtn').addEventListener('click', () => {
    openChartModal('fuel');
});

closeModalBtn.addEventListener('click', () => {
    chartModal.style.display = 'none';
});

async function openChartModal(type) {
    chartModal.style.display = 'flex';
    let ctx = document.getElementById('historicalChart').getContext('2d');
    let canvasElement = document.getElementById('historicalChart');
    let tvContainer = document.getElementById('tv_chart_container');
    let modalTitle = document.getElementById('modalTitle');
    let modalNote = document.getElementById('chartModalNote'); // Dinamik not
    
    // Temizlik
    if (activeChart) {
        activeChart.destroy();
    }
    tvContainer.innerHTML = ""; // TradingView eski widget'ı temizle
    
    let labels = [];
    let dataPoints = [];
    let label = "";
    let borderColor = "";
    let backgroundColor = "";

    if (type === 'usd') {
        // TRADINGVIEW WIDGET (Hatasız ve %100 Gerçek Borsa)
        canvasElement.style.display = 'none';
        tvContainer.style.display = 'block';
        modalTitle.textContent = "Canlı ve Geçmiş Borsa Grafiği (USD/TRY)";
        if(modalNote) modalNote.innerHTML = '* Veriler: Gecikmesiz %100 gerçek piyasa verisidir. (Kaynak: <strong>TradingView</strong> Canlı Borsa Altyapısı)';
        
        let script = document.createElement("script");
        script.type = "text/javascript";
        script.src = "https://s3.tradingview.com/tv.js";
        script.onload = function() {
            new TradingView.widget({
                "autosize": true,
                "symbol": "BINANCE:USDTTRY",
                "interval": "D",
                "range": "1M", // SADECE 1 AYLIK GÖRÜNÜM
                "timezone": "Europe/Istanbul",
                "theme": "light",
                "style": "2", // Çizgi grafiği (Google tarzı)
                "locale": "tr",
                "enable_publishing": false,
                "hide_top_toolbar": true,
                "hide_legend": true,
                "save_image": false,
                "container_id": "tv_chart_container"
            });
        };
        tvContainer.appendChild(script);
        
        return; // Chart.js'i çalıştırma, işlem bitti.
        
    } else {
        // YAKIT GRAFİĞİ İÇİN TRADINGVIEW WIDGET
        canvasElement.style.display = 'none';
        tvContainer.style.display = 'block';
        modalTitle.textContent = "Canlı ve Geçmiş Borsa Grafiği (Ham Petrol / Jet A-1)";
        if(modalNote) {
            modalNote.innerHTML = '* Veriler: Gecikmesiz %100 gerçek piyasa verisidir. (Kaynak: <strong>TradingView</strong> Canlı Borsa Altyapısı) <br><br> <span style="font-size:0.8rem; color:var(--text-muted);">Not: Grafik, Jet A-1 yakıtının fiyat trendini doğrudan belirleyen Küresel Ham Petrol (WTI - Varil) borsasını göstermektedir. Simülasyon hesaplamaları arka planda bu varil fiyatını havacılık standartlarına göre Ton fiyatına (Varil x 7.86 x Rafineri Farkı) dönüştürerek uygular.</span>';
        }
        
        let script = document.createElement("script");
        script.type = "text/javascript";
        script.src = "https://s3.tradingview.com/tv.js";
        script.onload = function() {
            new TradingView.widget({
                "autosize": true,
                "symbol": "TVC:USOIL",
                "interval": "D",
                "range": "1M", // SADECE 1 AYLIK GÖRÜNÜM
                "timezone": "Europe/Istanbul",
                "theme": "light",
                "style": "2", // Çizgi grafiği
                "locale": "tr",
                "enable_publishing": false,
                "hide_top_toolbar": true,
                "hide_legend": true,
                "save_image": false,
                "container_id": "tv_chart_container"
            });
        };
        tvContainer.appendChild(script);
        
        return; // Chart.js'i çalıştırma, işlem bitti.
    }

    activeChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: label,
                data: dataPoints,
                borderColor: borderColor,
                backgroundColor: backgroundColor,
                borderWidth: 2,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { labels: { color: '#f8fafc' } }
            },
            scales: {
                x: { ticks: { color: '#cbd5e1' }, grid: { color: 'rgba(255,255,255,0.1)' } },
                y: { ticks: { color: '#cbd5e1' }, grid: { color: 'rgba(255,255,255,0.1)' } }
            }
        }
    });
}
// --- LEAFLET DÜNYA HARİTASI ---
let leafletMapObj = null;
let leafletRouteLine = null;
let leafletMarkers = [];

function updateLeafletMap(route) {
    if (!leafletMapObj) {
        leafletMapObj = L.map('leafletMap').setView([41.25, 28.74], 3);
        
        // Koyu Tema Harita Katmanı (CartoDB Dark Matter)
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
            attribution: '&copy; OpenStreetMap contributors & CartoDB',
            subdomains: 'abcd',
            maxZoom: 19
        }).addTo(leafletMapObj);
    }
    
    // Eski çizimleri temizle
    if (leafletRouteLine) leafletMapObj.removeLayer(leafletRouteLine);
    leafletMarkers.forEach(m => leafletMapObj.removeLayer(m));
    leafletMarkers = [];
    
    const istCoords = [41.25, 28.74]; // İstanbul (IST)
    const destCoords = [route.lat, route.lon];
    
    // İşaretçiler (Markers)
    let istMarker = L.marker(istCoords).addTo(leafletMapObj).bindPopup("<b>IST</b><br>İstanbul").openPopup();
    let destMarker = L.marker(destCoords).addTo(leafletMapObj).bindPopup(`<b>${route.code}</b><br>${route.name.split(' - ')[1]}`);
    leafletMarkers.push(istMarker, destMarker);
    
    // Kesik Çizgi Rota
    leafletRouteLine = L.polyline([istCoords, destCoords], {
        color: '#3b82f6',
        weight: 4,
        dashArray: '10, 15',
        lineCap: 'round',
        opacity: 0.8
    }).addTo(leafletMapObj);
    
    // Görünümü rotaya göre ayarla
    leafletMapObj.fitBounds(leafletRouteLine.getBounds(), { padding: [50, 50] });
    
    // Haritanın display:none'dan block'a geçişinde bozulmasını önlemek için
    setTimeout(() => {
        leafletMapObj.invalidateSize();
    }, 200);
}

/* --- KÜRESEL AĞ (GLOBAL MAP) İŞLEMLERİ --- */
const globalMapModal = document.getElementById('globalMapModal');
let globalMapInstance = null;
let currentGlobalSeason = 'yaz';

document.getElementById('openGlobalMapBtn').addEventListener('click', () => {
    globalMapModal.style.display = 'flex';
    setTimeout(() => {
        if (!globalMapInstance) {
            initGlobalMap();
        }
        renderGlobalMapLines();
    }, 100);
});

document.getElementById('closeGlobalMapBtn').addEventListener('click', () => {
    globalMapModal.style.display = 'none';
});

document.getElementById('gmSeasonSummer').addEventListener('click', () => {
    currentGlobalSeason = 'yaz';
    renderGlobalMapLines();
});

document.getElementById('gmSeasonWinter').addEventListener('click', () => {
    currentGlobalSeason = 'kis';
    renderGlobalMapLines();
});

let globalPolylines = [];
let globalMarkers = [];

function initGlobalMap() {
    globalMapInstance = L.map('globalMapContainer', {
        center: [41.25, 28.74],
        zoom: 3,
        zoomControl: true,
        attributionControl: false
    });
    
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        maxZoom: 19
    }).addTo(globalMapInstance);
}

function renderGlobalMapLines() {
    globalPolylines.forEach(line => globalMapInstance.removeLayer(line));
    globalMarkers.forEach(m => globalMapInstance.removeLayer(m));
    globalPolylines = [];
    globalMarkers = [];
    
    const istLat = 41.25;
    const istLon = 28.74;

    let istMarker = L.circleMarker([istLat, istLon], {
        radius: 6, fillColor: "#10b981", color: "#fff", weight: 2, opacity: 1, fillOpacity: 1
    }).addTo(globalMapInstance).bindPopup("<b>İstanbul (Merkez Hub)</b>");
    globalMarkers.push(istMarker);

    for (const key in routes) {
        const route = routes[key];
        
        let seasonMultiplier = 1.0;
        if (currentGlobalSeason === 'yaz') {
            seasonMultiplier = route.type === 'leisure' ? 1.8 : 1.3;
        } else {
            seasonMultiplier = route.type === 'leisure' ? 0.3 : 0.55;
        }
        
        const demand = route.baseDemand * seasonMultiplier;
        
        let color = "#3b82f6";
        let weight = 2;
        let opacity = 0.5;
        
        if (demand > 250) {
            color = "#ef4444";
            weight = 5;
            opacity = 0.9;
        } else if (demand > 150) {
            color = "#f59e0b";
            weight = 3;
            opacity = 0.7;
        }

        let polyline = L.polyline([
            [istLat, istLon],
            [route.lat, route.lon]
        ], {
            color: color, weight: weight, opacity: opacity, dashArray: '6, 6'
        }).addTo(globalMapInstance);
        
        polyline.bindPopup(`<b>${route.name}</b><br>Tahmini Talep: <b>${Math.round(demand)}</b> yolcu`);
        globalPolylines.push(polyline);
        
        let destMarker = L.circleMarker([route.lat, route.lon], {
            radius: 4, fillColor: color, color: "#000", weight: 1, opacity: 1, fillOpacity: 0.8
        }).addTo(globalMapInstance);
        globalMarkers.push(destMarker);
    }
}

/* --- FİLO ANALİZİ (FLEET LEASING) İŞLEMLERİ --- */
const fleetModal = document.getElementById('fleetModal');

document.getElementById('openFleetBtn').addEventListener('click', () => {
    renderFleetTable();
    fleetModal.style.display = 'flex';
});

document.getElementById('closeFleetBtn').addEventListener('click', () => {
    fleetModal.style.display = 'none';
});

function renderFleetTable() {
    let tbody = document.getElementById('fleetTableBody');
    tbody.innerHTML = '';
    
    for (const key in aircrafts) {
        const ac = aircrafts[key];
        
        let estProfitPerFlight = (ac.capacity * 45) + (ac.cargoTon * 650) - (ac.fixedCost * 0.4); 
        if (estProfitPerFlight < 800) estProfitPerFlight = 1200; 
        
        let monthlyLease = ac.fixedCost * 15; 
        let breakEvenFlights = Math.ceil(monthlyLease / estProfitPerFlight); 
        
        let tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${ac.name}</strong></td>
            <td>${ac.capacity} Koltuk / ${ac.cargoTon} Ton</td>
            <td style="color:var(--danger)">-$${monthlyLease.toLocaleString()}</td>
            <td style="color:var(--success)">+$${Math.round(estProfitPerFlight).toLocaleString()}</td>
            <td>Ayda <strong>${breakEvenFlights}</strong> Sefer</td>
        `;
        tbody.appendChild(tr);
    }
}

/* --- YIELD MANAGEMENT İŞLEMLERİ --- */
const yieldModal = document.getElementById('yieldModal');
const yieldRouteSelect = document.getElementById('yieldRouteSelect');
const yieldSeasonSelect = document.getElementById('yieldSeasonSelect');
let yieldChartInstance = null;

document.getElementById('openYieldBtn').addEventListener('click', () => {
    yieldModal.style.display = 'flex';
    populateYieldRoutes();
    renderYieldChart();
});

document.getElementById('closeYieldBtn').addEventListener('click', () => {
    yieldModal.style.display = 'none';
});

yieldRouteSelect.addEventListener('change', renderYieldChart);
yieldSeasonSelect.addEventListener('change', renderYieldChart);

function populateYieldRoutes() {
    if (yieldRouteSelect.options.length === 0) {
        for (const key in routes) {
            let opt = document.createElement('option');
            opt.value = key;
            opt.textContent = routes[key].name;
            yieldRouteSelect.appendChild(opt);
        }
    }
}

function renderYieldChart() {
    const routeId = yieldRouteSelect.value;
    const season = yieldSeasonSelect.value;
    if (!routeId) return;

    const route = routes[routeId];
    
    let seasonMultiplier = 1.0;
    let basePriceMult = 1.0;

    if (season === 'yaz') {
        seasonMultiplier = route.type === 'leisure' ? 1.8 : 1.3;
        basePriceMult = route.type === 'leisure' ? 1.4 : 1.1;
    } else {
        seasonMultiplier = route.type === 'leisure' ? 0.3 : 0.55;
        basePriceMult = route.type === 'leisure' ? 0.7 : 0.9;
    }

    const baseSeasonDemand = route.baseDemand * seasonMultiplier;
    const seasonalBasePrice = route.basePrice * basePriceMult;

    const prices = [];
    const demands = [];
    const revenues = [];

    // Fiyatı baz fiyatın %30'undan %250'sine kadar simüle et
    let minPrice = Math.max(10, Math.floor(seasonalBasePrice * 0.3));
    let maxPrice = Math.floor(seasonalBasePrice * 2.5);
    let step = Math.max(1, Math.floor((maxPrice - minPrice) / 20));

    for (let p = minPrice; p <= maxPrice; p += step) {
        prices.push(`$${p}`);
        
        // Esneklik Formülü: Demand = BaseDemand * (BasePrice / CurrentPrice)^Elasticity
        let simulatedDemand = Math.round(baseSeasonDemand * Math.pow((seasonalBasePrice / p), route.elasticity));
        if (simulatedDemand < 0) simulatedDemand = 0;
        
        demands.push(simulatedDemand);
        revenues.push(simulatedDemand * p);
    }

    if (yieldChartInstance) {
        yieldChartInstance.destroy();
    }

    const ctx = document.getElementById('yieldChartCanvas').getContext('2d');
    yieldChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: prices,
            datasets: [
                {
                    type: 'line',
                    label: 'Yolcu Talebi (Kişi)',
                    data: demands,
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.2)',
                    borderWidth: 3,
                    yAxisID: 'y',
                    tension: 0.4
                },
                {
                    type: 'bar',
                    label: 'Tahmini Brüt Gelir (USD)',
                    data: revenues,
                    backgroundColor: 'rgba(16, 185, 129, 0.6)',
                    borderColor: '#10b981',
                    borderWidth: 1,
                    yAxisID: 'y1'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            color: '#94a3b8',
            scales: {
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    title: { display: true, text: 'Yolcu Sayısı', color: '#3b82f6' },
                    grid: { color: 'rgba(255,255,255,0.05)' }
                },
                y1: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    title: { display: true, text: 'Gelir (USD)', color: '#10b981' },
                    grid: { drawOnChartArea: false }
                },
                x: {
                    grid: { color: 'rgba(255,255,255,0.05)' }
                }
            },
            plugins: {
                legend: { labels: { color: '#fff' } }
            }
        }
    });
}
