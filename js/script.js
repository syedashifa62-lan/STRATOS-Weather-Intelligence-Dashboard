
// ==========================================
// STRATOS - WEATHER INTELLIGENCE
// ==========================================

// DOM ELEMENTS
const cityInput = document.getElementById("cityInput");
const searchButton = document.getElementById("searchButton");
const refreshButton = document.getElementById("refreshButton");
const statusMessage = document.getElementById("statusMessage");
const errorMessage = document.getElementById("errorMessage");
const historyList = document.getElementById("historyList");

let currentLocation = null;
let weatherMap = null;
let locationMarker = null;

// ==========================================
// MAP INITIALIZATION
// ==========================================

function initializeMap() {

    weatherMap = L.map("weatherMap", {
        zoomControl: false
    }).setView([24.8607, 67.0011], 5);

    // Standard OpenStreetMap tiles
    // No API key required

    L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
            attribution:
                '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
            maxZoom: 19
        }
    ).addTo(weatherMap);

    // Initial location marker

    locationMarker = L.circleMarker(
        [24.8607, 67.0011],
        {
            radius: 7,
            color: "#ffffff",
            weight: 2,
            fillColor: "#00b8d9",
            fillOpacity: 1
        }
    ).addTo(weatherMap);

    locationMarker.bindPopup("Weather search location");

    // Map controls

    document.getElementById("zoomIn").addEventListener("click", () => {
        weatherMap.zoomIn();
    });

    document.getElementById("zoomOut").addEventListener("click", () => {
        weatherMap.zoomOut();
    });

    document.getElementById("resetMap").addEventListener("click", () => {

        if (currentLocation) {
            weatherMap.setView(
                [
                    currentLocation.latitude,
                    currentLocation.longitude
                ],
                8
            );
        }

    });
}

// ==========================================
// UPDATE MAP LOCATION
// ==========================================

function updateMap(location) {

    const coordinates = [
        location.latitude,
        location.longitude
    ];

    weatherMap.flyTo(coordinates, 8, {
        duration: 1.4
    });

    locationMarker.setLatLng(coordinates);

    locationMarker.bindPopup(
        `<strong>${escapeHTML(location.name)}</strong><br>
         ${escapeHTML(location.country || "")}`
    );

    document.getElementById("mapLocation").textContent =
        `${location.name.toUpperCase()} · ${location.country || ""}`;

    const coordinateText =
        `LAT ${location.latitude.toFixed(2)} / LNG ${location.longitude.toFixed(2)}`;

    document.getElementById("coordinates").textContent =
        coordinateText;

    document.getElementById("mapCoordinates").textContent =
        coordinateText;
}

// ==========================================
// SAFE HTML TEXT
// ==========================================

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);

}

// ==========================================
// LOADING AND ERROR STATES
// ==========================================

function showLoading() {

    statusMessage.classList.add("show");

    errorMessage.classList.remove("show");

    searchButton.disabled = true;
    refreshButton.disabled = true;

}

function hideLoading() {

    statusMessage.classList.remove("show");

    searchButton.disabled = false;
    refreshButton.disabled = false;

}

function showError(message) {

    errorMessage.textContent = message;

    errorMessage.classList.add("show");

}

// ==========================================
// CITY GEOCODING API
// ==========================================

async function getCoordinates(city) {

    const url =
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=5&language=en&format=json`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(
            "Unable to search for this location. Please try again."
        );
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {

        throw new Error(
            "City not found. Check the spelling or try another city."
        );

    }

    return data.results[0];

}

// ==========================================
// WEATHER API
// ==========================================

async function getWeather(latitude, longitude) {

    const parameters = new URLSearchParams({

        latitude,
        longitude,

        current: [
            "temperature_2m",
            "relative_humidity_2m",
            "apparent_temperature",
            "is_day",
            "precipitation",
            "weather_code",
            "cloud_cover",
            "pressure_msl",
            "wind_speed_10m",
            "wind_direction_10m"
        ].join(","),

        hourly: [
            "temperature_2m",
            "precipitation_probability",
            "weather_code",
            "visibility",
            "uv_index"
        ].join(","),

        daily: [
            "sunrise",
            "sunset"
        ].join(","),

        timezone: "auto",
        forecast_days: "1"

    });

    const url =
        `https://api.open-meteo.com/v1/forecast?${parameters}`;

    const response = await fetch(url);

    if (!response.ok) {

        throw new Error(
            "Weather service is temporarily unavailable."
        );

    }

    return await response.json();

}

// ==========================================
// WEATHER CODE INFORMATION
// ==========================================

function getWeatherInfo(code, isDay = 1) {

    const conditions = {

        0: ["Clear sky", isDay ? "☀" : "☾"],
        1: ["Mainly clear", isDay ? "🌤" : "☾"],
        2: ["Partly cloudy", "⛅"],
        3: ["Overcast", "☁"],

        45: ["Fog", "🌫"],
        48: ["Depositing rime fog", "🌫"],

        51: ["Light drizzle", "🌦"],
        53: ["Moderate drizzle", "🌦"],
        55: ["Dense drizzle", "🌧"],
        56: ["Light freezing drizzle", "🌧"],
        57: ["Dense freezing drizzle", "🌧"],

        61: ["Slight rain", "🌧"],
        63: ["Moderate rain", "🌧"],
        65: ["Heavy rain", "🌧"],

        66: ["Light freezing rain", "🌧"],
        67: ["Heavy freezing rain", "🌧"],

        71: ["Slight snowfall", "❄"],
        73: ["Moderate snowfall", "❄"],
        75: ["Heavy snowfall", "❄"],
        77: ["Snow grains", "❄"],

        80: ["Slight rain showers", "🌦"],
        81: ["Moderate rain showers", "🌧"],
        82: ["Violent rain showers", "⛈"],

        85: ["Slight snow showers", "❄"],
        86: ["Heavy snow showers", "❄"],

        95: ["Thunderstorm", "⛈"],
        96: ["Thunderstorm with hail", "⛈"],
        99: ["Severe thunderstorm with hail", "⛈"]

    };

    return conditions[code] || ["Unknown conditions", "☁"];

}

// ==========================================
// WIND DIRECTION
// ==========================================

function getWindDirection(degrees) {

    const directions = [
        "N", "NNE", "NE", "ENE",
        "E", "ESE", "SE", "SSE",
        "S", "SSW", "SW", "WSW",
        "W", "WNW", "NW", "NNW"
    ];

    return directions[
        Math.round(degrees / 22.5) % 16
    ];

}

// ==========================================
// FORMAT TIME
// ==========================================

function formatTime(value) {

    if (!value) return "--:--";

    const date = new Date(value);

    return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    });

}

function getHourLabel(value, index) {

    if (index === 0) return "NOW";

    return new Date(value).toLocaleTimeString([], {
        hour: "numeric",
        hour12: true
    });

}

// ==========================================
// UPDATE CURRENT WEATHER
// ==========================================

function updateCurrentWeather(weather, location) {

    const current = weather.current;

    const info = getWeatherInfo(
        current.weather_code,
        current.is_day
    );

    document.getElementById("cityName").textContent =
        location.name;

    document.getElementById("countryName").textContent =
        [
            location.admin1,
            location.country
        ].filter(Boolean).join(", ");

    document.getElementById("temperature").innerHTML =
        `${Math.round(current.temperature_2m)}<sup>°C</sup>`;

    document.getElementById("weatherDescription").textContent =
        info[0];

    document.getElementById("weatherIcon").textContent =
        info[1];

    document.getElementById("feelsLike").textContent =
        `Feels like ${Math.round(current.apparent_temperature)}°C`;

    document.getElementById("humidity").innerHTML =
        `${current.relative_humidity_2m}<small>%</small>`;

    document.getElementById("wind").innerHTML =
        `${Math.round(current.wind_speed_10m)}<small> km/h</small>`;

    document.getElementById("pressure").innerHTML =
        `${Math.round(current.pressure_msl)}<small> hPa</small>`;

    document.getElementById("cloudCover").innerHTML =
        `${current.cloud_cover}<small>%</small>`;

    document.getElementById("windDirection").textContent =
        `Wind direction ${getWindDirection(current.wind_direction_10m)}`;

    document.getElementById("dayStatus").textContent =
        current.is_day
            ? "DAYTIME CONDITIONS"
            : "NIGHTTIME CONDITIONS";

    document.getElementById("weatherCode").textContent =
        `WEATHER CODE ${current.weather_code}`;

    setBar(
        "humidityBar",
        current.relative_humidity_2m
    );

    setBar(
        "windBar",
        current.wind_speed_10m / 60 * 100
    );

    setBar(
        "pressureBar",
        (current.pressure_msl - 950) / 120 * 100
    );

    setBar(
        "cloudBar",
        current.cloud_cover
    );

}

// ==========================================
// UPDATE WEATHER ANALYTICS
// ==========================================

function updateAnalytics(weather) {

    const current = weather.current;
    const hourly = weather.hourly;
    const daily = weather.daily;

    const currentTime =
        new Date(current.time).getTime();

    let closestIndex = 0;
    let smallestDifference = Infinity;

    hourly.time.forEach((time, index) => {

        const difference = Math.abs(
            new Date(time).getTime() - currentTime
        );

        if (difference < smallestDifference) {

            smallestDifference = difference;
            closestIndex = index;

        }

    });

    const precipitation = current.precipitation ?? 0;

    const visibility =
        hourly.visibility?.[closestIndex];

    const uv =
        hourly.uv_index?.[closestIndex];

    document.getElementById("precipitation").textContent =
        `${precipitation.toFixed(1)} mm`;

    document.getElementById("uvIndex").textContent =
        uv != null ? uv.toFixed(1) : "--";

    document.getElementById("visibility").textContent =
        visibility != null
            ? `${(visibility / 1000).toFixed(1)} km`
            : "-- km";

    setBar(
        "precipitationBar",
        Math.min(precipitation * 20, 100)
    );

    setBar(
        "uvBar",
        uv != null ? Math.min(uv / 11 * 100, 100) : 0
    );

    setBar(
        "visibilityBar",
        visibility != null
            ? Math.min(visibility / 10000 * 100, 100)
            : 0
    );

    document.getElementById("sunrise").textContent =
        formatTime(daily.sunrise?.[0]);

    document.getElementById("sunset").textContent =
        formatTime(daily.sunset?.[0]);

}

// ==========================================
// HOURLY FORECAST
// ==========================================

function updateForecast(weather) {

    const hourly = weather.hourly;

    const currentTime =
        new Date(weather.current.time).getTime();

    let startIndex = 0;
    let smallestDifference = Infinity;

    hourly.time.forEach((time, index) => {

        const difference = Math.abs(
            new Date(time).getTime() - currentTime
        );

        if (difference < smallestDifference) {

            smallestDifference = difference;
            startIndex = index;

        }

    });

    const forecastList =
        document.getElementById("forecastList");

    forecastList.innerHTML = "";

    for (let i = 0; i < 8; i++) {

        const index = startIndex + i;

        if (index >= hourly.time.length) break;

        const time = hourly.time[index];

        const temperature =
            hourly.temperature_2m[index];

        const rain =
            hourly.precipitation_probability[index] ?? 0;

        const code =
            hourly.weather_code[index];

        const info = getWeatherInfo(code, 1);

        const card = document.createElement("div");

        card.className = "forecast-card data-updated";

        card.innerHTML = `
            <div class="forecast-time">
                ${getHourLabel(time, i)}
            </div>

            <div class="forecast-icon">
                ${info[1]}
            </div>

            <div class="forecast-temp">
                ${Math.round(temperature)}°
            </div>

            <div class="forecast-rain">
                💧 ${rain}%
            </div>
        `;

        forecastList.appendChild(card);

    }

}

// ==========================================
// PROGRESS BARS
// ==========================================

function setBar(id, value) {

    const element = document.getElementById(id);

    if (!element) return;

    const safeValue = Math.max(
        0,
        Math.min(100, Number(value) || 0)
    );

    element.style.width = `${safeValue}%`;

}

// ==========================================
// SEARCH HISTORY - LOCAL STORAGE
// ==========================================

function getSearchHistory() {

    try {

        const saved = JSON.parse(
            localStorage.getItem("stratos-history")
        );

        return Array.isArray(saved) ? saved : [];

    } catch {

        return [];

    }

}

function saveSearch(location) {

    const history = getSearchHistory();

    const newEntry = {

        name: location.name,
        country: location.country || "",
        latitude: location.latitude,
        longitude: location.longitude

    };

    const filtered = history.filter(item =>

        item.name.toLowerCase() !==
            newEntry.name.toLowerCase() ||

        item.country.toLowerCase() !==
            newEntry.country.toLowerCase()

    );

    filtered.unshift(newEntry);

    localStorage.setItem(
        "stratos-history",
        JSON.stringify(filtered.slice(0, 3))
    );

    renderHistory();

}

function renderHistory() {

    const history = getSearchHistory();

    historyList.innerHTML = "";

    if (history.length === 0) {

        historyList.innerHTML =
            '<p class="empty-history">Your searches will appear here.</p>';

        return;

    }

    history.forEach(location => {

        const button = document.createElement("button");

        button.className = "history-item";

        button.innerHTML =
            `<span>⌖</span>${escapeHTML(location.name)}, ${escapeHTML(location.country)}`;

        button.addEventListener("click", () => {

            searchLocation(location.name);

        });

        historyList.appendChild(button);

    });

}

// ==========================================
// MAIN SEARCH FUNCTION
// ==========================================

async function searchLocation(city) {

    const searchTerm = city.trim();

    if (!searchTerm) {

        showError(
            "Please enter a city name before searching."
        );

        return;

    }

    showLoading();

    try {

        // Step 1: Find city coordinates

        const location = await getCoordinates(searchTerm);

        // Step 2: Fetch weather data

        const weather = await getWeather(
            location.latitude,
            location.longitude
        );

        // Step 3: Store selected location

        currentLocation = location;

        // Step 4: Update dashboard

        updateCurrentWeather(weather, location);

        updateAnalytics(weather);

        updateForecast(weather);

        updateMap(location);

        // Step 5: Save search history

        saveSearch(location);

        // Step 6: Animate new data

        document.querySelectorAll(
            ".current-panel, .intelligence-panel"
        ).forEach(element => {

            element.classList.remove("data-updated");

            void element.offsetWidth;

            element.classList.add("data-updated");

        });

        cityInput.value = "";

        document.getElementById("currentDate").textContent =
            new Date().toLocaleDateString([], {
                day: "2-digit",
                month: "short",
                year: "numeric"
            });

    } catch (error) {

        showError(
            error.message ||
            "Something went wrong. Please try again."
        );

    } finally {

        hideLoading();

    }

}

// ==========================================
// SEARCH EVENT LISTENERS
// ==========================================

searchButton.addEventListener("click", () => {

    searchLocation(cityInput.value);

});

cityInput.addEventListener("keydown", event => {

    if (event.key === "Enter") {

        searchLocation(cityInput.value);

    }

});

// ==========================================
// REFRESH WEATHER
// ==========================================

refreshButton.addEventListener("click", () => {

    if (currentLocation) {

        searchLocation(currentLocation.name);

    }

});

// ==========================================
// MOBILE NAVIGATION
// ==========================================

const mobileMenu =
    document.getElementById("mobileMenu");

const sidebar =
    document.getElementById("sidebar");

mobileMenu.addEventListener("click", () => {

    sidebar.classList.toggle("open");

});

document.querySelectorAll(".nav-link").forEach(link => {

    link.addEventListener("click", () => {

        document.querySelectorAll(".nav-link").forEach(item => {

            item.classList.remove("active");

        });

        link.classList.add("active");

        sidebar.classList.remove("open");

    });

});

// ==========================================
// INITIALIZE APPLICATION
// ==========================================

initializeMap();

renderHistory();

document.getElementById("currentDate").textContent =
    new Date().toLocaleDateString([], {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });

// Default location

searchLocation("Karachi");
