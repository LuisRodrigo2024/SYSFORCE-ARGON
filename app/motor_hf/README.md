---
title: ARGON motor
colorFrom: blue
colorTo: gray
sdk: gradio
app_file: app.py
pinned: false
---

# ARGON · motor de downscaling (Sysforce-Argon)

Modelo de Kaggle del equipo Sysforce-Argon (Hackathon IA PUCP 2026) como servicio: recibe el GFS
(ventanas de 3 horas) y devuelve los mapas de 3 km de RH, T, U y V. Los pesos se descargan del
repositorio del equipo al arrancar; `static.npz` se lee del secreto `STATIC_NPZ_B64`.

- `GET /`: estado del motor.
- `POST /predecir`: cuerpo `.npz` con `Xw` (N,3,17,13,4) y `times` (N,) → `.npz` con `Y` (N,70,35,4).
