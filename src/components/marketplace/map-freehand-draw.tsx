"use client";

import { useCallback, useEffect, useRef } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";

import {
  closePolygonRing,
  simplifyDrawAreaPoints,
  type GeoPoint,
} from "@/lib/marketplace/draw-area-polygon";

export function MapDrawInteractionMode({ drawActive }: { drawActive: boolean }) {
  const map = useMap();

  useEffect(() => {
    if (drawActive) {
      map.dragging.disable();
      map.getContainer().style.cursor = "crosshair";
    } else {
      map.dragging.enable();
      map.getContainer().style.cursor = "grab";
    }
  }, [map, drawActive]);

  return null;
}

export function FreehandPolygonDrawHandler({
  active,
  onStroke,
  onComplete,
}: {
  active: boolean;
  onStroke: (points: GeoPoint[]) => void;
  onComplete: (points: GeoPoint[]) => void;
}) {
  const map = useMap();
  const pointsRef = useRef<L.LatLng[]>([]);
  const drawingRef = useRef(false);

  useEffect(() => {
    if (!active) {
      pointsRef.current = [];
      drawingRef.current = false;
      onStroke([]);
    }
  }, [active, onStroke]);

  const appendPoint = useCallback(
    (latlng: L.LatLng) => {
      const pts = pointsRef.current;
      const last = pts[pts.length - 1];
      if (last && last.distanceTo(latlng) < 12) return;
      pts.push(latlng);
      onStroke(pts.map((p) => ({ lat: p.lat, lng: p.lng })));
    },
    [onStroke],
  );

  const finishStroke = useCallback(() => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const raw = pointsRef.current.map((p) => ({ lat: p.lat, lng: p.lng }));
    pointsRef.current = [];
    if (raw.length < 3) {
      onStroke([]);
      return;
    }
    const simplified = simplifyDrawAreaPoints(raw);
    onComplete(closePolygonRing(simplified));
  }, [onComplete, onStroke]);

  useMapEvents({
    mousedown(e) {
      if (!active) return;
      L.DomEvent.stopPropagation(e.originalEvent);
      drawingRef.current = true;
      pointsRef.current = [e.latlng];
      onStroke([{ lat: e.latlng.lat, lng: e.latlng.lng }]);
    },
    mousemove(e) {
      if (!active || !drawingRef.current) return;
      appendPoint(e.latlng);
    },
    mouseup(e) {
      if (!active || !drawingRef.current) return;
      L.DomEvent.stopPropagation(e.originalEvent);
      appendPoint(e.latlng);
      finishStroke();
    },
  });

  useEffect(() => {
    if (!active) return;

    const onTouchStart = (e: L.LeafletEvent) => {
      const te = e as L.LeafletMouseEvent;
      drawingRef.current = true;
      pointsRef.current = [te.latlng];
      onStroke([{ lat: te.latlng.lat, lng: te.latlng.lng }]);
    };
    const onTouchMove = (e: L.LeafletEvent) => {
      const te = e as L.LeafletMouseEvent;
      if (!drawingRef.current) return;
      appendPoint(te.latlng);
    };
    const onTouchEnd = () => {
      finishStroke();
    };

    map.on("touchstart", onTouchStart);
    map.on("touchmove", onTouchMove);
    map.on("touchend", onTouchEnd);
    return () => {
      map.off("touchstart", onTouchStart);
      map.off("touchmove", onTouchMove);
      map.off("touchend", onTouchEnd);
    };
  }, [active, appendPoint, finishStroke, map, onStroke]);

  return null;
}