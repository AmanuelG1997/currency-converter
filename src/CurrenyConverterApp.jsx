
/**
 * Currency converter application.
 *
 * This module loads reference exchange rates and currency metadata from the
 * Frankfurter API, converts values through USD, and renders historical pair
 * data as a small SVG chart.
 *
 * @module CurrencyConverter
 */

import { useState, useMemo, useEffect } from "react";

/**
 * A currency returned by the Frankfurter currencies endpoint.
 * @typedef {Object} Currency
 * @property {string} iso_code ISO 4217 currency code.
 * @property {string} name Human-readable currency name.
 */

/**
 * A historical exchange-rate observation.
 * @typedef {Object} HistoryPoint
 * @property {string} date ISO 8601 observation date.
 * @property {number} rate Exchange rate for the selected currency pair.
 */

/**
 * Maps supported ISO currency codes to country codes used to render flags.
 * The EU pseudo-country code is handled separately as a European Union flag.
 * @type {Readonly<Record<string, string>>}
 */
const currencyCountries = {
    USD: "US", EUR: "EU", GBP: "GB", JPY: "JP",
    ETB: "ET", CAD: "CA", AUD: "AU", CHF: "CH",
    CNY: "CN", INR: "IN", KRW: "KR", NZD: "NZ",
    ZAR: "ZA", BRL: "BR", MXN: "MX", SGD: "SG",
    HKD: "HK", AED: "AE", SAR: "SA", TRY: "TR",
    RUB: "RU", SEK: "SE", NOK: "NO", DKK: "DK",
    PLN: "PL", THB: "TH", PHP: "PH", IDR: "ID",
    MYR: "MY", PKR: "PK", BDT: "BD", NPR: "NP",
    KES: "KE", NGN: "NG", GHS: "GH", EGP: "EG",
    MAD: "MA", TND: "TN", TZS: "TZ", UGX: "UG",
    XAF: "CM", XOF: "SN", XCD: "AG", FJD: "FJ",
    ILS: "IL", TWD: "TW", VND: "VN", ARS: "AR",
    CLP: "CL", COP: "CO", PEN: "PE", UAH: "UA",
    ISK: "IS", RON: "RO", CZK: "CZ", HUF: "HU",
    BGN: "BG", RSD: "RS", GEL: "GE", IQD: "IQ",
    JOD: "JO", KWD: "KW", QAR: "QA", OMR: "OM",
    LKR: "LK", MUR: "MU", BWP: "BW", ZMW: "ZM"
};

/**
 * Converts an ISO currency code into a flag emoji.
 *
 * @param {string} currency ISO 4217 currency code.
 * @returns {string} Regional indicator emoji, or a globe for unknown currencies.
 */
function getCurrencyFlag(currency) {
    const country = currencyCountries[currency];

    if (country === "EU") return "🇪🇺";
    if (!country) return "🌐";

    return String.fromCodePoint(
        ...country.split("").map(char => 127397 + char.charCodeAt(0))
    );
}

/**
 * Filters currencies by ISO code or display name.
 *
 * The currently selected currency is retained at the start of the result when
 * it does not match the search term, preventing a select value from becoming
 * absent while the user is filtering its options.
 *
 * @param {Currency[]} currencies Available currency metadata.
 * @param {string} search Case-insensitive search text.
 * @param {string} selected Currently selected ISO currency code.
 * @returns {Currency[]} Matching currencies, with the selected currency first
 * when it is not matched.
 */
function getFilteredCurrencies(currencies, search, selected) {
    const term = search.trim().toLowerCase();

    const matching = currencies.filter(currency =>
        currency.iso_code.toLowerCase().includes(term) ||
        currency.name.toLowerCase().includes(term)
    );

    const selectedCurrency = currencies.find(
        currency => currency.iso_code === selected
    );

    if (
        selectedCurrency &&
        !matching.some(currency => currency.iso_code === selected)
    ) {
        return [selectedCurrency, ...matching];
    }

    return matching;
}

/**
 * Renders the complete currency conversion interface.
 *
 * State is split between the live conversion controls, latest-rate metadata,
 * and the historical chart. Latest rates are refreshed hourly, while
 * historical points are fetched whenever the pair or selected range changes.
 *
 * @returns {JSX.Element} Currency converter interface.
 */
export function CurrencyConverter() {

    /** @type {Currency[]} Initial options shown before metadata loads. */
    const fallbackCurrencies = [
        { iso_code: "USD", name: "United States Dollar" },
        { iso_code: "EUR", name: "Euro" },
        { iso_code: "GBP", name: "British Pound" },
        { iso_code: "JPY", name: "Japanese Yen" }
    ];

    // Conversion form state.
    const [amount, setAmount] = useState("1");
    const [fromCurrency, setFromCurrency] = useState("USD");
    const [toCurrency, setToCurrency] = useState("EUR");

    // Independent search terms for the source and target currency controls.
    const [fromSearch, setFromSearch] = useState("");
    const [toSearch, setToSearch] = useState("");

    // Latest-rate API state, including loading and refresh metadata.
    const [rates, setRates] = useState(null);
    const [currencyList, setCurrencyList] = useState(fallbackCurrencies);
    const [ratesLoading, setRatesLoading] = useState(true);
    const [ratesError, setRatesError] = useState("");
    const [rateObservationDate, setRateObservationDate] = useState("");
    const [lastUpdated, setLastUpdated] = useState(null);

    // Historical-rate API state and selected chart range.
    const [historyData, setHistoryData] = useState([]);
    const [historyRange, setHistoryRange] = useState("3M");
    const [historyLoading, setHistoryLoading] = useState(true);
    const [historyError, setHistoryError] = useState("");

    /**
     * Loads and alphabetically sorts the currency metadata used by both selects.
     * Runs once; the component retains the fallback list if this request fails.
     */
    useEffect(() => {
        const controller = new AbortController();

        /**
         * Requests supported currency metadata.
         * @returns {Promise<void>}
         */
        async function fetchCurrencies() {
            try {
                const response = await fetch(
                    "https://api.frankfurter.dev/v2/currencies",
                    { signal: controller.signal }
                );

                if (!response.ok) {
                    throw new Error("Could not load currencies.");
                }

                const data = await response.json();

                if (!Array.isArray(data)) {
                    throw new Error("Invalid currency data.");
                }

                const sortedCurrencies = data
                    .filter(item => item.iso_code && item.name)
                    .sort((a, b) =>
                        a.iso_code.localeCompare(b.iso_code)
                    );

                setCurrencyList(sortedCurrencies);

            } catch (err) {
                if (!controller.signal.aborted) {
                    console.error("Currency list error:", err);
                }
            }
        }

        fetchCurrencies();

        return () => controller.abort();
    }, []);

    /**
     * Loads USD-based latest reference rates and refreshes them hourly.
     * An abort controller and an active flag prevent stale updates after cleanup.
     */
    useEffect(() => {
        const controller = new AbortController();
        let active = true;

        /**
         * Requests latest rates and updates the observation date and refresh status.
         * @returns {Promise<void>}
         */
        async function fetchRates() {
            try {
                const response = await fetch(
                    "https://api.frankfurter.dev/v2/rates?base=USD",
                    { signal: controller.signal }
                );

                if (!response.ok) {
                    throw new Error("Unable to fetch exchange rates.");
                }

                const data = await response.json();

                if (!Array.isArray(data) || data.length === 0) {
                    throw new Error("No exchange rates available.");
                }

                const currencyRates = { USD: 1 };

                data.forEach(item => {
                    if (Number.isFinite(item.rate)) {
                        currencyRates[item.quote] = item.rate;
                    }
                });

                const latestDate = data.reduce(
                    (latest, item) =>
                        item.date > latest ? item.date : latest,
                    ""
                );

                if (!active) return;

                setRates(currencyRates);
                setRateObservationDate(latestDate);
                setLastUpdated(new Date());
                setRatesError("");

            } catch (err) {
                if (active && !controller.signal.aborted) {
                    setRatesError(err.message);
                }
            } finally {
                if (active) {
                    setRatesLoading(false);
                }
            }
        }

        fetchRates();

        const interval = window.setInterval(
            fetchRates,
            60 * 60 * 1000
        );

        return () => {
            active = false;
            controller.abort();
            window.clearInterval(interval);
        };

    }, []);

    /**
     * Restricts the select options to currencies represented by the latest
     * rates. The complete metadata list remains available until rates arrive.
     */
    const currencies = useMemo(() => {
        if (!rates) return currencyList;

        const available = currencyList.filter(currency =>
            Number.isFinite(rates[currency.iso_code])
        );

        return available.length ? available : currencyList;
    }, [currencyList, rates]);

    const filteredFrom = getFilteredCurrencies(
        currencies, fromSearch, fromCurrency
    );

    const filteredTo = getFilteredCurrencies(
        currencies, toSearch, toCurrency
    );

    const noFromMatch = fromSearch.trim() &&
        !currencies.some(currency =>
            currency.iso_code.toLowerCase().includes(fromSearch.trim().toLowerCase()) ||
            currency.name.toLowerCase().includes(fromSearch.trim().toLowerCase())
        );

    const noToMatch = toSearch.trim() &&
        !currencies.some(currency =>
            currency.iso_code.toLowerCase().includes(toSearch.trim().toLowerCase()) ||
            currency.name.toLowerCase().includes(toSearch.trim().toLowerCase())
        );

    /**
     * Converts the entered amount to the USD normalization base.
     * Invalid amounts, missing rates, and a zero source rate produce no result.
     * @type {number|null}
     */
    const amountInUSD = useMemo(() => {

        if (!rates || amount === "") return null;

        const numericAmount = Number(amount);
        const fromRate = rates[fromCurrency];

        if (
            !Number.isFinite(numericAmount) ||
            !Number.isFinite(fromRate) ||
            fromRate === 0
        ) {
            return null;
        }

        return numericAmount / fromRate;

    }, [amount, fromCurrency, rates]);

    /** @type {number|null} Final converted amount in the target currency. */
    const convertedAmount =
        amountInUSD !== null && rates &&
        Number.isFinite(rates[toCurrency])
            ? amountInUSD * rates[toCurrency]
            : null;

    /** @type {number|null} Direct cross-rate for the selected currency pair. */
    const currentRate = rates &&
        rates[fromCurrency] &&
        Number.isFinite(rates[toCurrency])
            ? rates[toCurrency] / rates[fromCurrency]
            : null;

    /**
     * Swaps the source and target currencies and clears both search fields.
     * @returns {void}
     */
    function swapCurrencies() {
        setFromCurrency(toCurrency);
        setToCurrency(fromCurrency);

        setFromSearch("");
        setToSearch("");
    }

    /**
     * Loads historical exchange rates whenever the pair or chart range changes.
     * Requests one month of daily data or longer ranges with weekly/monthly
     * grouping, as supported by Frankfurter.
     */
    useEffect(() => {
        const controller = new AbortController();

        /**
         * Fetches and normalizes observations for the selected currency pair.
         * @returns {Promise<void>}
         */
        async function fetchHistory() {
            setHistoryLoading(true);
            setHistoryError("");
            setHistoryData([]);

            try {
                const days = {
                    "1M": 30,
                    "3M": 90,
                    "6M": 180,
                    "1Y": 365
                }[historyRange];

                const today = new Date().toISOString().slice(0, 10);

                const startDate = new Date(
                    Date.now() - days * 24 * 60 * 60 * 1000
                ).toISOString().slice(0, 10);

                // Same currency always has a conversion rate of 1
                if (fromCurrency === toCurrency) {
                    setHistoryData([
                        { date: startDate, rate: 1 },
                        { date: today, rate: 1 }
                    ]);
                    return;
                }

                let grouping = "";

                if (historyRange === "3M") {
                    grouping = "&group=week";
                } else if (
                    historyRange === "6M" ||
                    historyRange === "1Y"
                ) {
                    grouping = "&group=month";
                }

                const url =
                    `https://api.frankfurter.dev/v2/rates?from=${startDate}` +
                    `&to=${today}` +
                    `&base=${fromCurrency}` +
                    `&quotes=${toCurrency}` +
                    grouping;

                const response = await fetch(url, {
                    signal: controller.signal
                });

                if (!response.ok) {
                    throw new Error("Historical rates are unavailable.");
                }

                const data = await response.json();

                const points = data
                    .filter(item =>
                        item.quote === toCurrency &&
                        Number.isFinite(item.rate)
                    )
                    .sort((a, b) => a.date.localeCompare(b.date))
                    .map(item => ({
                        date: item.date,
                        rate: item.rate
                    }));

                if (points.length === 0) {
                    throw new Error(
                        "No historical data is available for this currency pair."
                    );
                }

                setHistoryData(points);

            } catch (err) {
                if (!controller.signal.aborted) {
                    setHistoryError(err.message);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setHistoryLoading(false);
                }
            }
        }

        fetchHistory();

        return () => controller.abort();

    }, [fromCurrency, toCurrency, historyRange]);

    /**
     * Transforms historical observations into responsive SVG coordinates,
     * line/area paths, axis bounds, and period-change metadata.
     * @type {Object|null}
     */
    const chart = useMemo(() => {

        if (historyData.length === 0) return null;

        const width = 640;
        const height = 260;

        const left = 82;
        const right = 24;
        const top = 24;
        const bottom = 42;

        const values = historyData.map(item => item.rate);

        const minimum = Math.min(...values);
        const maximum = Math.max(...values);

        const padding = (maximum - minimum) * 0.15 ||
            Math.max(Math.abs(maximum) * 0.05, 0.01);

        const minBound = minimum - padding;
        const maxBound = maximum + padding;

        const plotWidth = width - left - right;
        const plotHeight = height - top - bottom;

        const points = historyData.map((item, index) => ({
            x: historyData.length === 1
                ? left + plotWidth / 2
                : left + (index / (historyData.length - 1)) * plotWidth,
            y: top + (
                (maxBound - item.rate) / (maxBound - minBound)
            ) * plotHeight,
            date: item.date,
            rate: item.rate
        }));

        const linePath = points
            .map((point, index) =>
                `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
            )
            .join(" ");

        const first = points[0];
        const last = points[points.length - 1];

        const areaPath =
            `${linePath} L ${last.x} ${height - bottom} ` +
            `L ${first.x} ${height - bottom} Z`;

        const gridLines = Array.from({ length: 4 }, (_, index) => {
            const fraction = index / 3;

            return {
                y: top + fraction * plotHeight,
                value: maxBound - fraction * (maxBound - minBound)
            };
        });

        const change = historyData.length > 1 && values[0] !== 0
            ? ((values[values.length - 1] - values[0]) / values[0]) * 100
            : 0;

        return {
            width,
            height,
            left,
            right,
            points,
            linePath,
            areaPath,
            gridLines,
            change,
            latestRate: last.rate,
            firstDate: first.date,
            lastDate: last.date
        };

    }, [historyData]);

    /**
     * Formats an exchange rate for display with two to four decimal places.
     * @param {number} value Exchange rate.
     * @returns {string} Locale-formatted rate.
     */
    function formatRate(value) {
        return value.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 4
        });
    }

    /**
     * Formats an ISO date as a short month-and-day label.
     * @param {string} date ISO 8601 date.
     * @returns {string} Human-readable date.
     */
    function formatDate(date) {
        return new Date(date + "T00:00:00").toLocaleDateString(
            "en-US",
            { month: "short", day: "numeric" }
        );
    }

    return (
        <div className="converter">

            {/* Application header */}
            <header className="converter-header">
                <div className="eyebrow">
                    <span className="live-dot"></span>
                    CURRENCY EXCHANGE
                </div>

                <h1>
                    Currency <span>Converter</span>
                </h1>

                <p>
                    Convert currencies using the latest available
                    reference exchange rates.
                </p>
            </header>

            {/* Main conversion section */}
            <section className="conversion-card">

                <div className="amount-field">
                    <label htmlFor="amount">Amount to convert</label>

                    <input
                        type="number"
                        id="amount"
                        min="0"
                        step="any"
                        value={amount}
                        onChange={e => setAmount(e.target.value)}
                        placeholder="Enter amount"
                    />
                </div>

                {/* Currency selection */}
                <div className="currency-grid">

                    <div className="currency-field">
                        <label htmlFor="fromSearch">Search currency</label>

                        <input
                            id="fromSearch"
                            type="search"
                            className="currency-search"
                            placeholder="Code or currency name..."
                            value={fromSearch}
                            onChange={e => setFromSearch(e.target.value)}
                        />

                        {noFromMatch && (
                            <p className="search-hint">
                                No matching currencies found.
                            </p>
                        )}

                        <label htmlFor="fromCurrency">From</label>

                        <select
                            id="fromCurrency"
                            value={fromCurrency}
                            onChange={e => {
                                setFromCurrency(e.target.value);
                                setFromSearch("");
                            }}
                        >
                            {filteredFrom.map(currency => (
                                <option
                                    key={currency.iso_code}
                                    value={currency.iso_code}
                                >
                                    {getCurrencyFlag(currency.iso_code)}{" "}
                                    {currency.iso_code} — {currency.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Swap button */}
                    <button
                        type="button"
                        className="swap-button"
                        onClick={swapCurrencies}
                        aria-label="Swap currencies"
                        title="Swap currencies"
                    >
                        ⇄
                    </button>

                    <div className="currency-field">
                        <label htmlFor="toSearch">Search currency</label>

                        <input
                            id="toSearch"
                            type="search"
                            className="currency-search"
                            placeholder="Code or currency name..."
                            value={toSearch}
                            onChange={e => setToSearch(e.target.value)}
                        />

                        {noToMatch && (
                            <p className="search-hint">
                                No matching currencies found.
                            </p>
                        )}

                        <label htmlFor="toCurrency">To</label>

                        <select
                            id="toCurrency"
                            value={toCurrency}
                            onChange={e => {
                                setToCurrency(e.target.value);
                                setToSearch("");
                            }}
                        >
                            {filteredTo.map(currency => (
                                <option
                                    key={currency.iso_code}
                                    value={currency.iso_code}
                                >
                                    {getCurrencyFlag(currency.iso_code)}{" "}
                                    {currency.iso_code} — {currency.name}
                                </option>
                            ))}
                        </select>
                    </div>

                </div>

                {/* Conversion result */}
                <div className="result-panel" aria-live="polite">

                    <span className="result-label">YOU WILL RECEIVE</span>

                    <h2>
                        {convertedAmount !== null
                            ? `${convertedAmount.toLocaleString("en-US", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2
                            })} ${toCurrency}`
                            : "—"}
                    </h2>

                    {currentRate !== null && (
                        <p>
                            1 {fromCurrency} = {formatRate(currentRate)} {toCurrency}
                        </p>
                    )}

                </div>

                {/* Rate loading and error messages */}
                {ratesLoading && !rates && (
                    <p className="status-message">Loading exchange rates...</p>
                )}

                {ratesError && !rates && (
                    <p className="error-message" role="alert">
                        {ratesError}
                    </p>
                )}

                {ratesError && rates && (
                    <p className="status-message">
                        Refresh failed. Showing previously loaded rates.
                    </p>
                )}

                {/* API information */}
                <div className="rate-information">

                    {rateObservationDate && (
                        <span>
                            Rate data: {rateObservationDate}
                        </span>
                    )}

                    {lastUpdated && (
                        <span>
                            Checked: {lastUpdated.toLocaleTimeString()}
                        </span>
                    )}

                </div>

                <p className="api-credit">
                    Exchange rates provided by{" "}
                    <a
                        href="https://frankfurter.dev/"
                        target="_blank"
                        rel="noreferrer"
                    >
                        Frankfurter
                    </a>
                </p>

            </section>

            {/* Historical chart section */}
            <section className="history-card">

                <div className="history-header">
                    <div>
                        <span className="eyebrow">EXCHANGE RATE HISTORY</span>
                        <h2>Historical Performance</h2>
                        <p>
                            {fromCurrency} to {toCurrency}
                        </p>
                    </div>

                    {chart && (
                        <div className={
                            chart.change >= 0 ? "change-badge positive" : "change-badge negative"
                        }>
                            {chart.change >= 0 ? "+" : ""}
                            {chart.change.toFixed(2)}%
                        </div>
                    )}
                </div>

                {/* Chart time-range buttons */}
                <div className="range-controls">
                    {["1M", "3M", "6M", "1Y"].map(range => (
                        <button
                            type="button"
                            key={range}
                            className={
                                historyRange === range
                                    ? "range-button active"
                                    : "range-button"
                            }
                            onClick={() => setHistoryRange(range)}
                            aria-pressed={historyRange === range}
                        >
                            {range}
                        </button>
                    ))}
                </div>

                {/* Chart content */}
                <div className="chart-container">

                    {historyLoading && (
                        <p className="chart-message">
                            Loading historical exchange rates...
                        </p>
                    )}

                    {historyError && !historyLoading && (
                        <p className="chart-message error-message">
                            {historyError}
                        </p>
                    )}

                    {!historyLoading && chart && (
                        <svg
                            viewBox="0 0 640 260"
                            className="history-chart"
                            role="img"
                            aria-label={
                                `Historical exchange rate of ${fromCurrency} to ${toCurrency}`
                            }
                        >

                            <defs>
                                <linearGradient
                                    id="chartGradient"
                                    x1="0"
                                    y1="0"
                                    x2="0"
                                    y2="1"
                                >
                                    <stop
    offset="0%"
    stopColor="#2563eb"
    stopOpacity="0.12"
/>
                                    <stop
    offset="100%"
    stopColor="#2563eb"
    stopOpacity="0"
/>
                                </linearGradient>
                            </defs>

                            {/* Horizontal grid lines */}
                            {chart.gridLines.map((line, index) => (
                                <g key={index}>
                                    <line
                                        x1={chart.left}
                                        x2={chart.width - chart.right}
                                        y1={line.y}
                                        y2={line.y}
                                        className="chart-grid-line"
                                    />

                                    <text
                                        x={chart.left - 12}
                                        y={line.y + 4}
                                        textAnchor="end"
                                        className="chart-axis-label"
                                    >
                                        {formatRate(line.value)}
                                    </text>
                                </g>
                            ))}

                            {/* Filled chart area */}
                            <path
                                d={chart.areaPath}
                                fill="url(#chartGradient)"
                            />

                            {/* Main chart line */}
                            <path
                                d={chart.linePath}
                                className="chart-line"
                            />

                            {/* Data points */}
                            {chart.points.map((point, index) => (
                                <circle
                                    key={point.date}
                                    cx={point.x}
                                    cy={point.y}
                                    r={index === chart.points.length - 1 ? 5 : 3}
                                    className="chart-point"
                                >
                                    <title>
                                        {point.date}: {point.rate}
                                    </title>
                                </circle>
                            ))}

                            {/* Date labels */}
                            <text
                                x={chart.left}
                                y={chart.height - 8}
                                textAnchor="start"
                                className="chart-axis-label"
                            >
                                {formatDate(chart.firstDate)}
                            </text>

                            <text
                                x={chart.width - chart.right}
                                y={chart.height - 8}
                                textAnchor="end"
                                className="chart-axis-label"
                            >
                                {formatDate(chart.lastDate)}
                            </text>

                        </svg>
                    )}

                </div>

                {chart && !historyLoading && (
                    <div className="chart-summary">
                        <div>
                            <span>Latest rate</span>
                            <strong>
                                {formatRate(chart.latestRate)}
                            </strong>
                        </div>

                        <div>
                            <span>Period change</span>
                            <strong className={
                                chart.change >= 0 ? "positive-text" : "negative-text"
                            }>
                                {chart.change >= 0 ? "+" : ""}
                                {chart.change.toFixed(2)}%
                            </strong>
                        </div>
                    </div>
                )}

                <p className="chart-footnote">
                    Historical reference rates. Past performance does not
                    predict future exchange rates.
                </p>

            </section>

        </div>
    );
}
