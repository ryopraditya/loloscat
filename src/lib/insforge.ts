/**
 * Insforge BaaS & Local Storage Service
 * Modular domain services:
 * - storageAdapter: persistent and fallback storage mechanisms
 * - client: Insforge client setup and configuration
 * - auth: Authentication and role management
 * - packages: Question packages & questions CRUD
 * - examResults: Exam history & results CRUD
 * - mistakes: Mistake bank & remedial tracking
 * - flashcards: Spaced repetition memory decks & cards
 * - leaderboard: Leaderboard entries and rankings
 * - storage: Image and asset upload service
 */
export * from './insforge/index';

