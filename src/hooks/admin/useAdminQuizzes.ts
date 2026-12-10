// src/hooks/admin/useAdminQuizzes.ts
"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { getAdminQuizPage } from "@/services/admin.service";
import type { AdminQuiz, QuizFilters } from "@/types/admin.types";

const PAGE_SIZE = 5; // Menggunakan rekomendasi PAGE_SIZE = 5

export function useAdminQuizzes() {
  const [quizzes, setQuizzes] = useState<AdminQuiz[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setLoadedPage] = useState(1);
  const [stats, setStats] = useState({ PRE_ZOO: 0, POST_ZOO: 0, RETENTION_1W: 0, RETENTION_1M: 0 });
  const requestId = useRef(0);
  const [error, setError] = useState<string | null>(null);

  // --- Filter State ---
  const [filters, setFilters] = useState<QuizFilters>({
    search: "",
    quizType: "all",
    ageCategory: "all",
    scope: "all",
  });

  // --- Pagination State ---
  const [requestedPage, setCurrentPage] = useState(1);

  const loadQuizzes = useCallback(async () => {
    const id = ++requestId.current;
    setError(null);
    const result = await getAdminQuizPage(filters, requestedPage);
    if (id !== requestId.current) return;
    if (result.success) {
      setQuizzes(result.data.items);
      setTotalCount(result.data.totalCount);
      setLoadedPage(result.data.page);
      setStats({ PRE_ZOO: 0, POST_ZOO: 0, RETENTION_1W: 0, RETENTION_1M: 0, ...result.data.stats });
    } else {
      setError(result.error.message);
    }
    setIsLoading(false);
  }, [filters, requestedPage]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadQuizzes(), filters.search ? 250 : 0);
    return () => {
      window.clearTimeout(timer);
      requestId.current += 1;
    };
  }, [filters.search, loadQuizzes]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const updateFilters = useCallback((partial: Partial<QuizFilters>) => {
    setFilters((prev) => ({ ...prev, ...partial }));
    setCurrentPage(1);
  }, []);

  return {
    quizzes,
    totalCount,
    isLoading,
    error,
    currentPage,
    totalPages,
    pageSize: PAGE_SIZE,
    setCurrentPage,
    filters,
    updateFilters,
    stats,
    refetch: loadQuizzes,
  };
}
