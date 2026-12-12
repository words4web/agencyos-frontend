import { useState, useEffect, useMemo } from "react";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import { useSearchParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ITicket,
  UpdateTicketPayload,
  CompletedDatePreset,
} from "@/types/ticket/ticket.types";
import { ETicketStatus, EUserRole, EProjectStatus, EEventType } from "@/enums";
import { useGetEvents } from "@/services/event/event.hooks";
import {
  useGetTickets,
  useInfiniteCompletedTickets,
  useCreateTicket,
  useUpdateTicket,
  useAddComment,
  useDeleteTicket,
} from "@/services/ticket/ticket.hooks";
import { useGetProjects } from "@/services/project/project.hooks";
import { useGetEmployees } from "@/services/employee/employee.hooks";
import {
  CreateTicketFormValues,
  AddCommentFormValues,
} from "@/schemas/ticket/ticket.schema";

function resolveCompletedDateBounds(preset: CompletedDatePreset): {
  completedFrom?: string;
  completedTo?: string;
} {
  const now = new Date();

  if (preset === "today") {
    const from = new Date(now);
    from.setHours(0, 0, 0, 0);
    const to = new Date(now);
    to.setHours(23, 59, 59, 999);
    return { completedFrom: from.toISOString(), completedTo: to.toISOString() };
  }

  if (preset === "this_week") {
    const dayOfWeek = now.getDay();
    const diffToMonday = (dayOfWeek + 6) % 7;
    const from = new Date(now);
    from.setDate(now.getDate() - diffToMonday);
    from.setHours(0, 0, 0, 0);
    const to = new Date(from);
    to.setDate(from.getDate() + 6);
    to.setHours(23, 59, 59, 999);
    return { completedFrom: from.toISOString(), completedTo: to.toISOString() };
  }

  if (preset === "this_month") {
    const from = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const to = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      0,
      23,
      59,
      59,
      999,
    );
    return { completedFrom: from.toISOString(), completedTo: to.toISOString() };
  }

  return {};
}

export function useKanban() {
  const router = useRouter();
  const { user } = useSelector((state: RootState) => state.auth);
  const isAdmin = user?.role === EUserRole.ADMIN;

  const [filterProject, setFilterProject] = useState("");
  const [filterAssignee, setFilterAssignee] = useState("");
  const [filterPriority, setFilterPriority] = useState("");

  const [completedDatePreset, setCompletedDatePreset] =
    useState<CompletedDatePreset>("this_week");
  const [completedCustomFrom, setCompletedCustomFrom] = useState("");
  const [completedCustomTo, setCompletedCustomTo] = useState("");

  const completedDateBounds = useMemo(() => {
    if (completedDatePreset === "custom") {
      return {
        completedFrom: completedCustomFrom || undefined,
        completedTo: completedCustomTo || undefined,
      };
    }
    return resolveCompletedDateBounds(completedDatePreset);
  }, [completedDatePreset, completedCustomFrom, completedCustomTo]);

  const activeQueryParams = {
    ...(filterProject && { projectId: filterProject }),
    ...(filterAssignee && { assigneeId: filterAssignee }),
    ...(filterPriority && { priority: filterPriority }),
    excludeStatus: ETicketStatus.COMPLETED,
  };

  const completedQueryParams = {
    ...(filterProject && { projectId: filterProject }),
    ...(filterAssignee && { assigneeId: filterAssignee }),
    ...(filterPriority && { priority: filterPriority }),
    ...completedDateBounds,
  };

  const { data: activeTickets = [], isLoading: isLoadingTickets } =
    useGetTickets(activeQueryParams);

  const {
    data: completedData,
    isLoading: isLoadingCompleted,
    fetchNextPage: fetchNextCompletedPage,
    hasNextPage: hasNextCompletedPage,
    isFetchingNextPage: isFetchingNextCompletedPage,
  } = useInfiniteCompletedTickets(completedQueryParams, true);

  const tickets = useMemo(() => {
    const completedTickets = completedData?.pages?.flat() || [];
    const seen = new Set(activeTickets.map((t) => t._id));
    return [
      ...activeTickets,
      ...completedTickets.filter((t) => !seen.has(t._id)),
    ];
  }, [activeTickets, completedData]);

  const weekRange = useMemo(() => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(todayStart);
    const daysUntilSunday = (7 - todayStart.getDay()) % 7;
    endOfWeek.setDate(todayStart.getDate() + daysUntilSunday);
    endOfWeek.setHours(23, 59, 59, 999);

    return {
      startDate: todayStart.toISOString(),
      endDate: endOfWeek.toISOString(),
    };
  }, []);

  const { data: weekEvents = [] } = useGetEvents(weekRange);

  const { onLeaveToday, onLeaveThisWeek } = useMemo(() => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(todayStart);
    todayEnd.setHours(23, 59, 59, 999);

    const leaveEvents = weekEvents.filter((ev) => ev.type === EEventType.LEAVE);

    const getEmployeeName = (ev: (typeof weekEvents)[number]) => {
      const firstParticipant = ev.participants?.[0];
      if (
        firstParticipant &&
        typeof firstParticipant === "object" &&
        "name" in firstParticipant
      ) {
        return firstParticipant.name;
      }
      return ev.title.split(" — ")[0] || "Employee";
    };

    const todayList: Array<{ id: string; name: string }> = [];
    const weekList: Array<{
      id: string;
      name: string;
      startDate: string;
      endDate: string;
    }> = [];

    for (const ev of leaveEvents) {
      const start = new Date(ev.startDate);
      const end = new Date(ev.endDate);
      const name = getEmployeeName(ev);

      if (start <= todayEnd && end >= todayStart) {
        todayList.push({ id: ev._id, name });
      } else if (start > todayEnd) {
        weekList.push({
          id: ev._id,
          name,
          startDate: ev.startDate,
          endDate: ev.endDate,
        });
      }
    }

    return { onLeaveToday: todayList, onLeaveThisWeek: weekList };
  }, [weekEvents]);

  const { data: projects = [] } = useGetProjects(EProjectStatus.ACTIVE);
  const { data: employees = [] } = useGetEmployees(isAdmin);

  const createTicketMutation = useCreateTicket();
  const updateTicketMutation = useUpdateTicket();
  const addCommentMutation = useAddComment();
  const deleteTicketMutation = useDeleteTicket();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createError, setCreateError] = useState("");

  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  const selectedTicket = selectedTicketId
    ? tickets?.find((t) => t?._id === selectedTicketId) || null
    : null;

  const searchParams = useSearchParams();
  const ticketIdParam = searchParams.get("ticketId");

  useEffect(() => {
    if (ticketIdParam && tickets?.length > 0) {
      const match = tickets?.find((t) => t?._id === ticketIdParam);
      if (match) {
        setTimeout(() => {
          setSelectedTicketId(match?._id);
        }, 0);
      }
    }
  }, [ticketIdParam, tickets]);

  const handleCreateTicket = (values: CreateTicketFormValues) => {
    setCreateError("");
    const payload = {
      ...values,
      tags: values.tags
        ? values.tags
            ?.split(",")
            ?.map((t) => t?.trim())
            ?.filter(Boolean)
        : [],
    };
    createTicketMutation.mutate(payload, {
      onSuccess: () => setIsCreateOpen(false),
      onError: (err: unknown) => {
        const error = err as { response?: { data?: { message?: string } } };
        setCreateError(
          error.response?.data?.message || "Failed to create ticket",
        );
      },
    });
  };

  const handleUpdateTicket = (
    ticketId: string,
    payload: UpdateTicketPayload,
  ) => {
    updateTicketMutation.mutate(
      { ticketId, payload },
      {
        onSuccess: (response) => {
          const updated = response.data?.data;
          if (updated && selectedTicketId === ticketId) {
            setSelectedTicketId(null);
          }
          toast.success("Ticket updated successfully!");
        },
        onError: (err: any) => {
          const errorMsg =
            err?.response?.data?.message ||
            "Failed to update ticket. Please try again.";
          toast.error(errorMsg);
        },
      },
    );
  };

  const handleAddComment = (values: AddCommentFormValues) => {
    if (!selectedTicket) return;
    addCommentMutation.mutate({
      ticketId: selectedTicket._id,
      payload: { content: values.content },
    });
  };

  const handleDeleteTicket = (ticketId: string) => {
    deleteTicketMutation.mutate(ticketId, {
      onSuccess: () => {
        if (selectedTicketId === ticketId) {
          setSelectedTicketId(null);
        }
        toast.success("Ticket deleted successfully!");
      },
      onError: (err: any) => {
        const errorMsg =
          err?.response?.data?.message ||
          "Failed to delete ticket. Please try again.";
        toast.error(errorMsg);
      },
    });
  };

  const handleCloseDetails = () => {
    setSelectedTicketId(null);
    router.replace("/kanban");
  };

  const clearFilters = () => {
    setFilterProject("");
    setFilterAssignee("");
    setFilterPriority("");
    setCompletedDatePreset("this_week");
    setCompletedCustomFrom("");
    setCompletedCustomTo("");
  };

  return {
    isAdmin,
    filterProject,
    setFilterProject,
    filterAssignee,
    setFilterAssignee,
    filterPriority,
    setFilterPriority,
    completedDatePreset,
    setCompletedDatePreset,
    completedCustomFrom,
    setCompletedCustomFrom,
    completedCustomTo,
    setCompletedCustomTo,
    tickets,
    projects,
    employees,
    isCreateOpen,
    setIsCreateOpen,
    createError,
    selectedTicket,
    setSelectedTicket: (ticket: ITicket | null) =>
      setSelectedTicketId(ticket ? ticket._id : null),
    handleCloseDetails,
    handleCreateTicket,
    handleUpdateTicket,
    handleDeleteTicket,
    handleAddComment,
    clearFilters,
    isCreatingTicket: createTicketMutation.isPending,
    isCommentsPending: addCommentMutation.isPending,
    isDeletingTicket: deleteTicketMutation.isPending,
    isUpdatingTicket: updateTicketMutation.isPending,
    isLoadingTickets,
    onLeaveToday,
    onLeaveThisWeek,
    isLoadingCompleted,
    hasNextCompletedPage,
    isFetchingNextCompletedPage,
    fetchNextCompletedPage,
  };
}
