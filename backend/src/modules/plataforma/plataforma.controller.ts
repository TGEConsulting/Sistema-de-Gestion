import type { Request, Response } from "express";
import * as plataformaService from "./plataforma.service";

export async function listarPaquetes(_req: Request, res: Response) {
  res.json(await plataformaService.listarPaquetes());
}

export async function crearPaquete(req: Request, res: Response) {
  res.status(201).json(await plataformaService.crearPaquete(req.body));
}

export async function actualizarPaquete(req: Request, res: Response) {
  res.json(await plataformaService.actualizarPaquete(req.params.id, req.body));
}

export async function eliminarPaquete(req: Request, res: Response) {
  await plataformaService.eliminarPaquete(req.params.id);
  res.status(204).send();
}

export async function listarEmpresas(_req: Request, res: Response) {
  res.json(await plataformaService.listarEmpresas());
}

export async function crearEmpresa(req: Request, res: Response) {
  res.status(201).json(await plataformaService.crearEmpresa(req.body));
}

export async function actualizarEmpresa(req: Request, res: Response) {
  res.json(await plataformaService.actualizarEmpresa(req.params.id, req.body));
}
