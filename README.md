# Currency Converter

A modern, responsive currency converter built with React and Vite. The application uses the [Frankfurter API](https://frankfurter.dev/) to retrieve exchange rates, convert currencies, and display historical exchange-rate trends.

## Overview

Currency Converter allows users to convert between supported currencies using reference exchange rates. It provides a simple interface for selecting currencies, searching for specific currencies, comparing exchange rates, and viewing historical currency performance.

## Features

- **Currency Conversion:** Convert amounts between supported currencies using exchange rates retrieved from the Frankfurter API.
- **Currency Search:** Find currencies by their currency code or full name.
- **Currency Flags:** Display country or currency-area flags alongside currency options where a mapping is available.
- **Swap Currencies:** Quickly reverse the selected source and target currencies.
- **Historical Exchange Rates:** View historical exchange-rate trends through an interactive chart.
- **Multiple Time Ranges:** Analyze exchange-rate history over 1 month, 3 months, 6 months, and 1 year.
- **Automatic Rate Refresh:** The application periodically requests updated exchange-rate data.
- **Responsive Design:** A clean interface that adapts to desktop and mobile screens.
- **Error Handling:** Display loading states and useful messages when exchange-rate data is unavailable.

## Technologies Used

| Technology | Purpose |
|---|---|
| React | Building the user interface and managing application state |
| JavaScript (ES6+) | Application logic and currency calculations |
| Vite | Development server and build tool |
| CSS3 | Responsive styling and visual design |
| Frankfurter API | Retrieving exchange rates and historical data |
| SVG | Rendering the historical exchange-rate chart |

### React Concepts Implemented

- `useState` for managing application state.
- `useEffect` for fetching API data and managing periodic updates.
- `useMemo` for memoizing currency conversion calculations and chart data.
- Conditional rendering for loading states, errors, and conversion results.
- Array methods such as `map`, `filter`, and `sort` for handling currency data.

## API Integration

This project uses the [Frankfurter API](https://frankfurter.dev/), a free exchange-rate API that does not require an API key.

The application uses the following endpoints:

**1. Retrieve available currencies**

```text
https://api.frankfurter.dev/v2/currencies
```

**2. Retrieve the latest exchange rates**

```text
https://api.frankfurter.dev/v2/rates?base=USD
```

**3. Retrieve historical exchange rates**

The application dynamically constructs historical requests based on the selected currencies and time range.

```text
https://api.frankfurter.dev/v2/rates?from=START_DATE&to=END_DATE&base=USD&quotes=EUR
```

Historical requests can also use weekly or monthly grouping.

**Note:** The API provides reference exchange rates rather than continuously updating forex trading prices. The application checks for updated data hourly, but the availability of newer rates depends on the data provider.

## Getting Started

Follow these instructions to run the project on your local machine.

### Prerequisites

Make sure you have installed:

- [Node.js](https://nodejs.org/)
- npm (included with Node.js)
- Git

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/YOUR-USERNAME/currency-converter.git
```

**2. Navigate into the project directory**

```bash
cd currency-converter
```

**3. Install dependencies**

```bash
npm install
```

**4. Start the development server**

```bash
npm run dev
```

**5. Open the application**

Vite will provide a local development URL, usually:

```text
http://localhost:5173
```

Open this address in your browser.

## Building for Production

To create an optimized production build, run:

```bash
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

## Project Structure

```text
currency-converter/
│
├── public/
│
├── src/
│   ├── App.jsx
│   ├── App.css
│   ├── CurrencyConverterApp.jsx
│   ├── index.css
│   └── main.jsx
│
├── index.html
├── package.json
├── package-lock.json
├── .gitignore
└── README.md
```

## Future Improvements

Potential improvements for future versions include:

- Adding more detailed currency information.
- Improving currency flag coverage.
- Adding interactive chart tooltips.
- Allowing users to save their favorite currency pairs.
- Supporting additional historical data comparisons.

## Acknowledgements

- [Frankfurter API](https://frankfurter.dev/) for providing exchange-rate data.
- [React](https://react.dev/) for the frontend library.
- [Vite](https://vite.dev/) for the development environment.

## License

This project is open-source and available for educational and personal use. A formal license can be added to the repository if redistribution terms need to be defined.

---

**Developed as a React project to practice API integration, state management, data visualization, and responsive frontend development.**
