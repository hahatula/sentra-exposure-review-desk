FROM node:24-bookworm AS build
WORKDIR /desk
COPY . .
RUN npm ci && npm run build && npm run seed && npm prune --omit=dev

FROM node:24-bookworm-slim
WORKDIR /desk
ENV NODE_ENV=production
COPY --from=build /desk/package.json ./
COPY --from=build /desk/node_modules ./node_modules
COPY --from=build /desk/dist/api ./dist/api
COPY --from=build /desk/apps/web/dist ./apps/web/dist
COPY --from=build /desk/desk.sqlite ./
USER node
EXPOSE 8100
CMD ["node", "dist/api/main.js"]
