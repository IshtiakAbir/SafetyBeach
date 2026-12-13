import React from 'react';
import { Link } from 'react-router-dom';
import { inputStyle, labelStyle, pageStyle, buttonStyle } from './styles.js';

export const Field = ({ label, ...props }) => (
  <label style={labelStyle}>
    {label}
    <input style={inputStyle} {...props} />
  </label>
);

const links = [
  ['module1', 'Module 1: Transport Cost'],
  ['module2', 'Module 2: Reports & Complaints'],
  ['module3', 'Module 3: Trip Planner'],
  ['module4', 'Module 4: Safety Map']
];

export const Page = ({ current, title, subtitle, error, children }) => (
  <div style={pageStyle}>
    <div style={{ maxWidth: '1050px', margin: 'auto', padding: '25px 18px 60px' }}>
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '22px' }}>
        {links.map(([id, label]) => (
          <Link key={id} to={`/dashboard/feature4/${id}`} style={{ ...buttonStyle, textDecoration: 'none', background: id === current ? '#f59e0b' : '#23384d', color: id === current ? '#111' : '#fff' }}>
            {label}
          </Link>
        ))}
      </div>
      <h1 style={{ marginBottom: '4px' }}>{title}</h1>
      <p style={{ color: '#aaa' }}>{subtitle}</p>
      {error && <p role="alert" style={{ color: '#ff8b8b' }}>{error}</p>}
      {children}
    </div>
  </div>
);
