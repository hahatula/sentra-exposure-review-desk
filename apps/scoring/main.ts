import { createScorer } from './app'
createScorer().listen(Number(process.env.PORT || 8101), '0.0.0.0')
