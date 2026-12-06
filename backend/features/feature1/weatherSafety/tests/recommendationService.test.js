import test from 'node:test';
import assert from 'node:assert/strict';
import { generateRecommendations } from '../services/recommendationService.js';

const now = Date.now();

const weather = {
  location: "Cox's Bazar",
  temperature: 28,
  humidity: 70,
  windSpeed: 12,
  rainfall: 0,
  condition: 'Clear',
  createdAt: new Date(now).toISOString()
};

function status(result, activity) {
  return result.recommendations.find(
    item => item.activity === activity
  ).status;
}

test('Clear weather does not guarantee beach safety', () => {
  const result = generateRecommendations(weather, [], now);

  assert.equal(result.dataQuality, 'RECENT_RECORD');
  assert.equal(status(result, 'Swimming'), 'UNVERIFIED');
  assert.equal(status(result, 'Surfing'), 'UNVERIFIED');
  assert.equal(status(result, 'Beach Visit'), 'UNVERIFIED');
});

test('Thunderstorm triggers avoid recommendations', () => {
  const result = generateRecommendations({
    ...weather,
    condition: 'Thunderstorm'
  }, [], now);

  assert.ok(result.recommendations.every(
    item => item.status === 'AVOID'
  ));
});

test('Active danger alert triggers avoid recommendations', () => {
  const alerts = [{
    location: weather.location,
    severity: 'DANGER',
    active: true
  }];

  const result = generateRecommendations(weather, alerts, now);

  assert.ok(result.recommendations.every(
    item => item.status === 'AVOID'
  ));
});

test('Rainfall triggers beach visit caution', () => {
  const result = generateRecommendations({
    ...weather,
    rainfall: 5,
    condition: 'Rainy'
  }, [], now);

  assert.equal(status(result, 'Beach Visit'), 'CAUTION');
});

test('Outdated weather is marked stale', () => {
  const result = generateRecommendations({
    ...weather,
    createdAt: new Date(now - 60 * 60 * 1000).toISOString()
  }, [], now);

  assert.equal(result.dataQuality, 'STALE');
  assert.ok(result.recommendations.every(
    item => item.status === 'UNVERIFIED'
  ));
});

test('Missing weather fields are detected', () => {
  const result = generateRecommendations({
    ...weather,
    windSpeed: undefined
  }, [], now);

  assert.equal(result.dataQuality, 'INCOMPLETE');
});

test('Alerts from other beaches are ignored', () => {
  const alerts = [{
    location: 'Kuakata',
    severity: 'DANGER',
    active: true
  }];

  const result = generateRecommendations(weather, alerts, now);

  assert.equal(status(result, 'Beach Visit'), 'UNVERIFIED');
});

test('Inactive alerts are ignored', () => {
  const alerts = [{
    location: weather.location,
    severity: 'DANGER',
    active: false
  }];

  const result = generateRecommendations(weather, alerts, now);

  assert.equal(status(result, 'Beach Visit'), 'UNVERIFIED');
});
