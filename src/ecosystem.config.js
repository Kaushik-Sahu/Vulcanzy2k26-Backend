module.exports = {
  apps: [{
    name: "Vulcanzy2k26-Backend",   
    script: "src/server.js",    
    instances: 1,                 
    autorestart: true,            
    watch: false,                 
    max_memory_restart: '800M',   
    env: {
      NODE_ENV: "development",
      PORT: 4000,
      CLIENT_URL: "http://localhost:5173",
      SERVER_URL: "http://localhost:4000"
    },
    env_production: {
      NODE_ENV: "production",
      PORT: 80,
      CLIENT_URL: "https://vulcanzy.nitandhra.ac.in",
      SERVER_URL: "https://vulcanzy.nitandhra.ac.in"
    }
  }]
};