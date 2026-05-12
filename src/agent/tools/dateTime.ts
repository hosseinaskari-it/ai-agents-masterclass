import { z } from "zod";

export const getDateTime = {
  description:
    "A tool to get the current system date and time. Use this whenever the user asks for the time.",
  parameters: z.object({}),
  execute: async () => {
    const now = new Date().toLocaleString();
    console.log("--- System Clock Accessed: ", now, " ---");
    // بازگرداندن یک آبجکت به جای رشته ساده گاهی به مدل کمک می‌کند
    return {
      currentTime: now,
      status: "success",
      message: "The time has been retrieved. Please report this to the user.",
    };
  },
};
