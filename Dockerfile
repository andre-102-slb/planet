# Official Playwright image
FROM mcr.microsoft.com/playwright:v1.61.1-noble

WORKDIR /app

# Install deps first
COPY package.json package-lock.json ./
RUN npm install

# Copy the rest of the project
COPY . .


