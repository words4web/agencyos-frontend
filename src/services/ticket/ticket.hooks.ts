import {
  useQuery,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { ETicketStatus } from "@/enums";
import { ticketService } from "./ticket.service";
import {
  GetTicketsParams,
  CreateTicketPayload,
  UpdateTicketPayload,
  AddCommentPayload,
} from "@/types/ticket/ticket.types";

export const useGetTickets = (params?: GetTicketsParams, enabled = true) => {
  return useQuery({
    queryKey: ["tickets", params],
    queryFn: async () => {
      const response = await ticketService.getTickets(params);
      return response.data?.data || [];
    },
    enabled,
  });
};

export const COMPLETED_TICKETS_PAGE_SIZE = 20;

export const useInfiniteCompletedTickets = (
  params?: Omit<
    GetTicketsParams,
    "status" | "excludeStatus" | "page" | "limit"
  >,
  enabled = false,
) => {
  return useInfiniteQuery({
    queryKey: ["tickets", "completed", params],
    queryFn: async ({ pageParam = 1 }) => {
      const response = await ticketService.getTickets({
        ...params,
        status: ETicketStatus.COMPLETED,
        page: pageParam,
        limit: COMPLETED_TICKETS_PAGE_SIZE,
      });
      return response.data?.data || [];
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      return lastPage.length === COMPLETED_TICKETS_PAGE_SIZE
        ? allPages.length + 1
        : undefined;
    },
    enabled,
  });
};

export const useCreateTicket = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateTicketPayload) => {
      return ticketService.createTicket(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
  });
};

export const useUpdateTicket = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: {
      ticketId: string;
      payload: UpdateTicketPayload;
    }) => {
      return ticketService.updateTicket(
        variables?.ticketId,
        variables?.payload,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
  });
};

export const useAddComment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: {
      ticketId: string;
      payload: AddCommentPayload;
    }) => {
      return ticketService.addComment(variables.ticketId, variables.payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
  });
};

export const useDeleteTicket = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ticketId: string) => {
      return ticketService.deleteTicket(ticketId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
  });
};

export const useUnlockTicket = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: {
      ticketId: string;
      payload: { newDueDate: string; waivePenalty: boolean };
    }) => {
      return ticketService.unlockTicket(variables.ticketId, variables.payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
  });
};

export const useRequestUnlock = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: { ticketId: string; reason: string }) =>
      ticketService.requestUnlock(variables.ticketId, variables.reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
  });
};
