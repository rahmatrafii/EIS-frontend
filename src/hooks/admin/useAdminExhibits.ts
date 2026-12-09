// src/hooks/admin/useAdminExhibits.ts
"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { getAdminExhibitPage, deactivateExhibit, activateExhibit, hardDeleteExhibit } from "@/services/admin.service";
import { useToast } from "@/stores/ToastContext";
import type { AdminExhibit, ExhibitFilters } from "@/types/admin.types";

const PAGE_SIZE = 10;

export function useAdminExhibits() {
  // --- Data State ---
  const [exhibits, setExhibits] = useState<AdminExhibit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setLoadedPage] = useState(1);
  const [availableZones, setZones] = useState<string[]>([]);
  const requestId = useRef(0);
  const [error, setError] = useState<string | null>(null);

  // --- Filter State ---
  const [filters, setFilters] = useState<ExhibitFilters>({
    search: "",
    zone: "",
    status: "all",
  });

  // --- Pagination State ---
  const [requestedPage, setCurrentPage] = useState(1);

  // --- Deactivation State ---
  const [deactivatingId, setDeactivatingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const { toast } = useToast();

  const loadExhibits = useCallback(async () => {
    const id = ++requestId.current;
    setError(null);
    try {
      const result = await getAdminExhibitPage(filters, requestedPage);
      if (id !== requestId.current) return;
      if (result.success) {
        setExhibits(result.data.items);
        setTotalCount(result.data.totalCount);
        setLoadedPage(result.data.page);
        setZones(result.data.zones);
      } else {
        setError(result.error.message);
      }
    } finally {
      if (id === requestId.current) setIsLoading(false);
    }
  }, [filters, requestedPage]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadExhibits(), filters.search ? 250 : 0);
    return () => {
      window.clearTimeout(timer);
      requestId.current += 1;
    };
  }, [filters.search, loadExhibits]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  // --- Actions ---
  async function handleDeactivate(exhibitId: number) {
    setDeactivatingId(exhibitId);
    const result = await deactivateExhibit(exhibitId);
    if (result.success) {
      toast.success("Kandang berhasil dinonaktifkan.");
      await loadExhibits();
    } else {
      toast.error(result.error.message);
    }
    setDeactivatingId(null);
  }

  async function handleActivate(exhibitId: number) {
    setDeactivatingId(exhibitId);
    const result = await activateExhibit(exhibitId);
    if (result.success) {
      toast.success("Kandang berhasil diaktifkan.");
      await loadExhibits();
    } else {
      toast.error(result.error.message);
    }
    setDeactivatingId(null);
  }

  async function handleDelete(exhibitId: number) {
    setDeletingId(exhibitId);
    const result = await hardDeleteExhibit(exhibitId);
    if (result.success) {
      toast.success("Kandang berhasil dihapus secara permanen.");
      await loadExhibits();
    } else {
      toast.error(result.error.message);
    }
    setDeletingId(null);
  }

  function updateFilters(partial: Partial<ExhibitFilters>) {
    setFilters((prev) => ({ ...prev, ...partial }));
    setCurrentPage(1);
  }

  return {
    exhibits,
    totalCount,
    availableZones,
    isLoading,
    error,
    deactivatingId,
    deletingId,
    currentPage,
    totalPages,
    pageSize: PAGE_SIZE,
    setCurrentPage,
    filters,
    updateFilters,
    handleDeactivate,
    handleActivate,
    handleDelete,
    refetch: loadExhibits,
  };
}
