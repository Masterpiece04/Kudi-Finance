import { NextRequest, NextResponse } from "next/server";
import { runInterpreterAgent } from "@/app/lib/interpreter-agent";
import { runTransactionAgent, Transaction } from "@/app/lib/transaction-agent";
import { runConversationAgent } from "@/app/lib/conversation-agent";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { message, transactions = [] } = body as { message: string; transactions: Transaction[] };

    if (!message?.trim()) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    // Agent pipeline
    const interpreted = runInterpreterAgent(message);
    const transaction = runTransactionAgent(interpreted);
    const response = runConversationAgent(interpreted, transaction, transactions);

    return NextResponse.json({
      interpreted,
      transaction,
      response,
    });
  } catch {
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
}
