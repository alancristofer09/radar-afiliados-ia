
.radar-discovery {
  margin-top: 24px;
}

.radar-results {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 16px;
  margin-top: 20px;
}

.radar-result-card {
  padding: 20px;
  border: 1px solid var(--border, #263449);
  border-radius: 14px;
  background: var(--card, #172337);
}

.radar-result-top,
.radar-result-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}

.radar-result-card h3 {
  margin: 16px 0 10px;
}

.radar-result-card p {
  line-height: 1.55;
}

.radar-detail {
  margin-top: 16px;
  padding-top: 10px;
  border-top: 1px solid var(--border, #263449);
}

.radar-result-actions {
  margin-top: 18px;
}

.radar-result-actions a {
  text-decoration: none;
  padding: 10px 14px;
  border-radius: 8px;
}

.radar-result-actions button {
  flex: 1;
}
