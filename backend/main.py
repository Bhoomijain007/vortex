from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from modules.budget_setup.router import router as setup_router

app = FastAPI(title="Budget Planner — Role 1: Budget Setup API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(setup_router)

@app.get("/")
def health_check():
    return {
        "status": "online",
        "role": "Role 1 — Budget Setup & Allocation",
        "docs": "http://localhost:8001/docs",
    }
