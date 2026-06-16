# React Native Assignment: "MyWatchlist" App

## Objective

Build a mobile application called MyWatchlist that allows users to browse, search, and
favorite financial instruments (e.g., stocks, crypto, forex). The app should simulate a
minimal version of a trading watchlist tool, emphasizing real-time UI updates, state
management, and clean architecture.

## Features & Requirements

### 1. Main Watchlist Screen

- Display a list of 10–15 mock instruments with:
- Real-time simulation: Update prices randomly every 5 seconds.
- Allow sorting (e.g., by Name, Price, % Change).

### 2. Search Screen

- Search by name or symbol.
- Allow adding a searched instrument to the watchlist.

### 3. Favorites Screen

- Show only favorited instruments.
- Allow unfavoriting directly from here.

### 4. Details Screen

- Tap on an item to view:
  - Full name, symbol
  - Line chart of mock historical prices (use a chart lib like Victory Native or Recharts)
  - "Remove from watchlist" and "Add/Remove from favorites" options
  - Name (e.g., "Bitcoin")
  - Symbol (e.g., "BTC/USD")
  - Price
  - % Change (color-coded: green for positive, red for negative)
  - Favorite (star toggle icon)

### 5. Persistence

- Persist user preferences (watchlist + favorites) across sessions using local storage
  (e.g., AsyncStorage).

### 6. Bonus (optional)

- Dark mode toggle
- Basic login (mocked with any credentials)
- Data fetched from a real public API

## Technical Requirements

- Use React Native CLI or Expo (candidate's choice)
- Use TypeScript
- Implement component-based structure with clean architecture
- Use a global state management approach (e.g., Zustand, Redux, Jotai, or React Context)
- Use React Navigation
- Handle loading, error, and empty states gracefully

## Submission

- GitHub repo (or ZIP)
- README with setup instructions, design decisions, and known limitations
- Short note (1–2 paragraphs) explaining how you'd improve this if given more time

## Evaluation Criteria

- Code quality: Type safety, component structure, naming, architecture
- UI polish: Layout, spacing, responsive design
- State management: Efficient and scalable approach
- Performance: Avoid unnecessary re-renders, optimize updates
- Creativity & UX: Transitions, usability, attention to detail
- Completeness and how well extra features are handled if attempted
