# Product & Inventory Management Application

A full-stack Product & Inventory Management system consisting of a shared REST API, a responsive React.js web application, and a React Native (Expo) mobile application.

## Structure

- `mock-api/` — Express REST API with JSON persistence (`data/db.json`) on port `5000`
- `react-web/` — React.js + Vite + Tailwind CSS + React Router + Axios web application
- `react-native/` — React Native (Expo) + React Navigation + Axios mobile application

## Running Locally

### 1. Start the REST API
```bash
cd mock-api
npm install
npm start
```
The API listens at `http://localhost:5000/api`.

### 2. Start the Web App
```bash
cd react-web
npm install
npm run dev
```
Open `http://localhost:5001`.

### 3. Start the Mobile App
```bash
cd react-native
npm install
npm start
```
Use Expo Go, an Android emulator (`10.0.2.2:5000`), or an iOS simulator (`localhost:5000`).
