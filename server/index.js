import app from './app.js';

const port = process.env.PORT || 3333;

app.listen(port, () => {
  console.log(`API Plataforma Obra 360 em http://localhost:${port}`);
});
