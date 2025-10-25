// script.js

// === ТВОЙ КЛЮЧ (вставь сюда) ===
const GOLD_API_KEY = 'goldapi-1gdpigsmh64fhf8-io'; // ← твой ключ

const tableBody = document.getElementById('metrics-table');

// === Форматирование чисел ===
function formatNumber(num) {
  return new Intl.NumberFormat('en-US').format(Math.floor(num));
}

// === Получение цены биткоина (без ключа) ===
async function fetchBitcoinPrice() {
  try {
    const response = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd');
    const data = await response.json();
    return data.bitcoin.usd;
  } catch (error) {
    console.error('Не удалось загрузить цену биткоина:', error);
    return null;
  }
}

// === Получение цены золота (с твоим ключом) ===
async function fetchGoldPrice() {
  try {
    const response = await fetch('https://www.goldapi.io/api/XAU/USD', {
      method: 'GET',
      headers: {
        'x-access-token': GOLD_API_KEY
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Ошибка GoldAPI:', response.status, errorText);
      return null;
    }

    const data = await response.json();
    return data.price; // цена за 1 унцию золота в USD
  } catch (error) {
    console.error('Не удалось загрузить цену золота:', error);
    return null;
  }
}

// === Получение исторических данных за год назад ===
async function fetchBitcoinPriceAYearAgo() {
  try {
    // Coingecko позволяет получить цену на конкретную дату
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
    const dateStr = oneYearAgo.toISOString().split('T')[0]; // YYYY-MM-DD

    const response = await fetch(`https://api.coingecko.com/api/v3/coins/bitcoin/history?date=${dateStr}`);
    const data = await response.json();
    return data.market_data.current_price.usd;
  } catch (error) {
    console.warn('Не удалось загрузить историческую цену BTC:', error);
    return null;
  }
}

async function fetchGoldPriceAYearAgo() {
  try {
    // GoldAPI поддерживает исторические данные по дате
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
    const dateStr = oneYearAgo.toISOString().split('T')[0].replace(/-/g, ''); // YYYYMMDD

    const response = await fetch(`https://www.goldapi.io/api/XAU/USD/${dateStr}`, {
      headers: { 'x-access-token': GOLD_API_KEY }
    });

    if (!response.ok) {
      console.warn('Исторические данные золота недоступны для этой даты');
      return null;
    }

    const data = await response.json();
    return data.price;
  } catch (error) {
    console.warn('Не удалось загрузить историческую цену золота:', error);
    return null;
  }
}

// === Расчёт изменений за год ===
function calculateChange(current, past) {
  if (past === null || current === null) return '—';
  const change = ((current - past) / past) * 100;
  return (change >= 0 ? '+' : '') + change.toFixed(1) + '%';
}

// === Основная функция ===
async function renderDashboard() {
  // Получаем текущие цены
  const btcPrice = await fetchBitcoinPrice();
  const goldPrice = await fetchGoldPrice();

  // Получаем цены год назад (для расчёта изменений)
  const btcPriceYearAgo = await fetchBitcoinPriceAYearAgo();
  const goldPriceYearAgo = await fetchGoldPriceAYearAgo();

  if (btcPrice === null || goldPrice === null) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="4" class="text-center py-4 text-red-400">
          Ошибка загрузки данных. Проверь консоль (F12).
        </td>
      </tr>
    `;
    return;
  }

  // Примерные цены в USD (можно уточнить)
  const USD_PER_KWH = 0.15;        // электричество
  const USD_PER_LOAF = 2.5;        // хлеб
  const USD_PER_HOUR = 50;         // час работы инженера

  // Покупательная способность
  const metrics = [
    {
      asset: 'BTC',
      metric: 'kWh of electricity',
      value: formatNumber(btcPrice / USD_PER_KWH),
      change: calculateChange(btcPrice / USD_PER_KWH, btcPriceYearAgo ? btcPriceYearAgo / USD_PER_KWH : null)
    },
    {
      asset: 'BTC',
      metric: 'Loaves of bread (US)',
      value: formatNumber(btcPrice / USD_PER_LOAF),
      change: calculateChange(btcPrice / USD_PER_LOAF, btcPriceYearAgo ? btcPriceYearAgo / USD_PER_LOAF : null)
    },
    {
      asset: 'Gold',
      metric: 'Loaves of bread (US)',
      value: formatNumber(goldPrice / USD_PER_LOAF),
      change: calculateChange(goldPrice / USD_PER_LOAF, goldPriceYearAgo ? goldPriceYearAgo / USD_PER_LOAF : null)
    },
    {
      asset: 'BTC',
      metric: 'Hours of engineer work',
      value: formatNumber(btcPrice / USD_PER_HOUR),
      change: calculateChange(btcPrice / USD_PER_HOUR, btcPriceYearAgo ? btcPriceYearAgo / USD_PER_HOUR : null)
    },
    {
      asset: 'Gold',
      metric: 'Hours of engineer work',
      value: formatNumber(goldPrice / USD_PER_HOUR),
      change: calculateChange(goldPrice / USD_PER_HOUR, goldPriceYearAgo ? goldPriceYearAgo / USD_PER_HOUR : null)
    }
  ];

  // Рендер таблицы
  tableBody.innerHTML = metrics.map(item => {
    const assetClass = item.asset === 'BTC' ? 'asset-btc' : 'asset-gold';
    const changeClass = item.change === '—' ? '' : (item.change.startsWith('+') ? 'change-up' : 'change-down');
    return `
      <tr>
        <td class="${assetClass}">${item.asset}</td>
        <td class="metric">${item.metric}</td>
        <td class="value">${item.value}</td>
        <td class="${changeClass}">${item.change}</td>
      </tr>
    `;
  }).join('');
}

// Запуск
renderDashboard();

function copyAsTextTable() {
  const metrics = [
    { asset: 'BTC', metric: 'kWh of electricity', value: '743,666', change: '+63.5%' },
    { asset: 'BTC', metric: 'Loaves of bread (US)', value: '44,620', change: '+63.5%' },
    { asset: 'Gold', metric: 'Loaves of bread (US)', value: '1,645', change: '+51.2%' },
    { asset: 'BTC', metric: 'Hours of engineer work', value: '2,231', change: '+63.5%' },
    { asset: 'Gold', metric: 'Hours of engineer work', value: '82', change: '+51.2%' }
  ];

  // Заголовки
  const headers = ['Asset', 'Metric', 'Value', 'Change (1Y)'];
  
  // Вычисляем максимальную длину в каждой колонке
  const colWidths = headers.map((_, i) => 
    Math.max(
      headers[i].length,
      ...metrics.map(row => 
        (i === 0 ? row.asset : 
         i === 1 ? row.metric : 
         i === 2 ? row.value : row.change
        ).toString().length
      )
    )
  );

  // Форматируем строку с выравниванием по левому краю
  const padRight = (str, len) => str.toString().padEnd(len);

  // Собираем таблицу
  let output = '';
  output += headers.map((h, i) => padRight(h, colWidths[i])).join('  ') + '\n';
  output += metrics.map(row => 
    [
      padRight(row.asset, colWidths[0]),
      padRight(row.metric, colWidths[1]),
      padRight(row.value, colWidths[2]),
      padRight(row.change, colWidths[3])
    ].join('  ')
  ).join('\n');

  // Копируем в буфер
  navigator.clipboard.writeText(output).then(() => {
    const btn = document.getElementById('copy-btn');
    btn.textContent = 'Copied!';
    setTimeout(() => btn.textContent = 'Copy as text table', 1500);
  });
}

// Подключаем кнопку
document.getElementById('copy-btn')?.addEventListener('click', copyAsTextTable);