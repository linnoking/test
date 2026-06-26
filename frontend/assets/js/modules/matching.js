const MatchingModule = {
  async getDemands(params) {
    return Api.getDemands(params);
  },

  async createDemand(data) {
    return Api.createDemand(data);
  },

  async runMatching(demandId) {
    return Api.runMatching(demandId);
  },

  async getMatches(params) {
    return Api.getMatches(params);
  },

  async confirmMatch(matchId) {
    return Api.confirmMatch(matchId);
  },

  renderMatchCard(match) {
    const scorePercent = Math.round((match.score || 0) * 100);
    return `
      <div class="match-card">
        <div class="match-score-badge">${scorePercent}</div>
        <div style="padding-right:60px">
          <h4 style="margin-bottom:var(--space-2)">${match.commodity || '-'}</h4>
          <p style="font-size:0.875rem;color:var(--text-secondary);margin-bottom:var(--space-3)">
            Petani: ${match.farmer_name || '-'}<br>
            Volume: ${match.estimated_volume_ton || '-'} ton<br>
            Jarak: ${match.distance_km || '-'} km
          </p>
          <div class="score-bar">
            <div class="score-bar-track"><div class="score-bar-fill" style="width:${scorePercent}%"></div></div>
            <span class="score-value">${scorePercent}%</span>
          </div>
          <div style="margin-top:var(--space-3)">
            <span class="status-badge status-${match.status || 'PENDING'}">${match.status || 'PENDING'}</span>
            ${match.status === 'PENDING' ? `<button class="btn btn-primary btn-sm btn-confirm-match" data-match-id="${match.id}" style="margin-left:var(--space-2)">Konfirmasi</button>` : ''}
          </div>
        </div>
      </div>
    `;
  }
};
