import express from "express";
import { createContainer, type ContainerOptions } from "../container.ts";
import { errorHandler, orderRoutes } from "./OrderController.ts";

/** Arma la aplicación Express sin abrir el puerto, para poder probarla. */
export function createApp(options?: ContainerOptions) {
  const app = express();
  app.use(express.json());
  app.use("/api", orderRoutes(createContainer(options)));
  app.use(errorHandler);
  return app;
}
