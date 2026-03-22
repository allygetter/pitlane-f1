// src/services/ergast.service.ts
import axios from "axios";
import { prisma } from "../config/prisma";
import { env } from "../config/env";
import { logger } from "../utils/logger";

const BASE = env.ERGAST_BASE_URL;

const http = axios.create({
  baseURL: BASE,
  timeout: 10000,
  headers: { Accept: "application/json" },
});

export const ergastService = {
  async syncSeasons() {
    try {
      const { data } = await http.get("/seasons.json?limit=100");
      const seasons = data?.MRData?.SeasonTable?.Seasons || [];

      for (const s of seasons) {
        await prisma.season.upsert({
          where: { year: Number(s.season) },
          update: {},
          create: { year: Number(s.season), url: s.url },
        });
      }
      logger.info(`Synced ${seasons.length} seasons from Ergast`);
    } catch (err) {
      logger.error("Failed to sync seasons", err);
    }
  },

  async syncSeason(year: number) {
    try {
      const { data } = await http.get(`/${year}.json?limit=25`);
      const races = data?.MRData?.RaceTable?.Races || [];

      // Ensure season exists
      await prisma.season.upsert({
        where: { year },
        update: {},
        create: { year },
      });

      for (const r of races) {
        const circuit = r.Circuit;
        const ergastId = `${year}_${r.round}`;

        await prisma.race.upsert({
          where: { ergastId },
          update: { raceName: r.raceName, date: new Date(`${r.date}T${r.time || "00:00:00Z"}`) },
          create: {
            ergastId,
            season: year,
            round: Number(r.round),
            raceName: r.raceName,
            circuitId: circuit.circuitId,
            circuitName: circuit.circuitName,
            country: circuit.Location.country,
            locality: circuit.Location.locality,
            lat: parseFloat(circuit.Location.lat),
            lng: parseFloat(circuit.Location.long),
            date: new Date(`${r.date}T${r.time || "00:00:00Z"}`),
            time: r.time,
            url: r.url,
          },
        });
      }

      logger.info(`Synced ${races.length} races for ${year}`);
    } catch (err) {
      logger.error(`Failed to sync season ${year}`, err);
    }
  },

  async syncRaceResults(year: number, round: number) {
    try {
      const { data } = await http.get(`/${year}/${round}/results.json`);
      const raceData = data?.MRData?.RaceTable?.Races?.[0];
      if (!raceData) return;

      const ergastId = `${year}_${round}`;
      const race = await prisma.race.findUnique({ where: { ergastId } });
      if (!race) return;

      for (const result of raceData.Results) {
        const drv = result.Driver;
        const con = result.Constructor;

        // Upsert driver
        await prisma.driver.upsert({
          where: { driverId: drv.driverId },
          update: { firstName: drv.givenName, lastName: drv.familyName, nationality: drv.nationality, url: drv.url },
          create: {
            driverId: drv.driverId,
            code: drv.code,
            number: drv.permanentNumber ? Number(drv.permanentNumber) : null,
            firstName: drv.givenName,
            lastName: drv.familyName,
            nationality: drv.nationality,
            dob: drv.dateOfBirth ? new Date(drv.dateOfBirth) : null,
            url: drv.url,
          },
        });

        // Upsert constructor
        await prisma.constructor.upsert({
          where: { constructorId: con.constructorId },
          update: { name: con.name, nationality: con.nationality, url: con.url },
          create: { constructorId: con.constructorId, name: con.name, nationality: con.nationality, url: con.url },
        });

        // Upsert result
        const driver = await prisma.driver.findUnique({ where: { driverId: drv.driverId } });
        const constructor = await prisma.constructor.findUnique({ where: { constructorId: con.constructorId } });
        if (!driver || !constructor) continue;

        await prisma.raceResult.upsert({
          where: { raceId_driverId: { raceId: race.id, driverId: driver.id } },
          update: {
            position: result.position ? Number(result.position) : null,
            points: parseFloat(result.points),
            status: result.status,
          },
          create: {
            raceId: race.id,
            driverId: driver.id,
            constructorId: constructor.id,
            grid: result.grid ? Number(result.grid) : null,
            position: result.position ? Number(result.position) : null,
            positionText: result.positionText,
            points: parseFloat(result.points),
            laps: result.laps ? Number(result.laps) : null,
            status: result.status,
            fastestLap: result.FastestLap?.rank === "1",
            fastestLapTime: result.FastestLap?.Time?.time,
          },
        });
      }

      logger.info(`Synced results for ${year} R${round}`);
    } catch (err) {
      logger.error(`Failed to sync results ${year}/${round}`, err);
    }
  },
};
