const TraceabilityModule = {
  async getBatches() {
    return Api.getBatches();
  },

  async getChain(batchId) {
    return Api.getBatchChain(batchId);
  },

  async verify(batchId) {
    return Api.verifyBatch(batchId);
  },

  async createBatch(data) {
    return Api.createBatch(data);
  },

  async appendBlock(batchId, data) {
    return Api.appendBlock(batchId, data);
  },

  renderBlock(block, isLast) {
    const eventTypeIcons = {
      HARVEST: '\uD83C\uDF3E', GRADING: '\u2B50', TRANSFER: '\uD83D\uDCE4', DELIVERY: '\uD83D\uDE9A', RECEIVED: '\u2705'
    };
    const icon = eventTypeIcons[block.event_type] || '\uD83D\uDCCB';
    return `
      <div class="chain-block valid">
        <div class="block-index">Block #${block.block_index}</div>
        <div class="block-event">
          <span style="font-size:1.25rem">${icon}</span>
          <span class="block-event-type">${block.event_type}</span>
          <span style="color:var(--text-muted);font-size:0.8125rem;margin-left:auto">${UI.formatDateTime(block.created_at)}</span>
        </div>
        <div class="block-hash">Hash: ${block.current_hash?.substring(0, 32)}...</div>
      </div>
      ${!isLast ? '<div class="chain-connector"><i data-lucide="arrow-down" style="width:16px;height:16px"></i></div>' : ''}
    `;
  }
};
