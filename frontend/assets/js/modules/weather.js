const WeatherModule = {
  async getForecast(province, district) {
    return Api.getWeather(province, district);
  },

  renderWeatherCards(containerId, forecast) {
    const container = document.getElementById(containerId);
    if (!container || !forecast) return;
    container.innerHTML = forecast.map(day => `
      <div class="weather-day">
        <div class="weather-day-name">${new Date(day.date).toLocaleDateString('id-ID', { weekday: 'short' })}</div>
        <div class="weather-icon">${UI.getWeatherIcon(day.condition)}</div>
        <div class="weather-temp">${day.temp_max}\u00B0C</div>
        <div class="weather-cond">${day.condition}</div>
        <div class="weather-rain">\u2602 ${Math.round(day.rainfall_mm)} mm</div>
      </div>
    `).join('');
  },

  updateMiniWidget(data) {
    const el = document.getElementById('weather-mini-text');
    if (el && data && data.forecast && data.forecast[0]) {
      el.textContent = `${data.forecast[0].temp_max}\u00B0C`;
    }
  }
};
