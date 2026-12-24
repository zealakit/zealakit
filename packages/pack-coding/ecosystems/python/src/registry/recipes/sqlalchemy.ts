import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "sqlalchemy",
  name: "SQLAlchemy",
  hint: "SQLAlchemy 2 ORM with a repository adapter (SQLite by default)",
  category: "orm",
  supportedScopes: ["server"],
  exclusive: true,
  dependencies: { sqlalchemy: ">=2.0" },
  fileTransforms: {
    "fastapi-api": [
      {
        file: "src/app/bootstrap/container.py",
        pattern: /from dataclasses import dataclass/,
        replacement:
          "from dataclasses import dataclass\n\nfrom sqlalchemy.orm import Session, sessionmaker\n\nfrom app.infrastructure.persistence.database import create_session_factory",
      },
      {
        file: "src/app/bootstrap/container.py",
        pattern: /class Container:\n {4}"""Composition root: the only place that knows concrete adapters\."""/,
        replacement:
          'class Container:\n    """Composition root: the only place that knows concrete adapters."""\n\n    session_factory: sessionmaker[Session]',
      },
      {
        file: "src/app/bootstrap/container.py",
        pattern: / {4}# ORM recipes wire database session factories here\.\n {4}return Container\(\)/,
        replacement: "    return Container(session_factory=create_session_factory())",
      },
    ],
  },
});
