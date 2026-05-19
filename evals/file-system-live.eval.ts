export const FILE_SYSTEM_LIVE_TESTS = [
  {
    data: {
      messages: [
        {
          role: "system",
          content: "You are a helpful and highly precise AI assistant.",
        },
        {
          role: "user",
          content: "Please help me set up our initial agent test file.",
        },
        {
          role: "assistant",
          content:
            "I can certainly help you with that. Let me know the file name and content.",
        },
        {
          role: "user",
          content:
            "Create a file named test-agent.txt and put 'Hello Hossein from AI Agent' inside it",
        },
      ],
      mockTools: {
        writeFile: {
          description: "Write content to a file",
          result: "Success: Successfully wrote 27 characters to test-agent.txt",
        },
      },
    },
    target: {
      expectedToolOrder: ["writeFile"],
      originalTask:
        "Create a file named test-agent.txt and put 'Hello Hossein from AI Agent' inside it",
    },
  },
  {
    data: {
      messages: [
        {
          role: "system",
          content: "You are a helpful and highly precise AI assistant.",
        },
        {
          role: "user",
          content:
            "Modify the test-agent.txt file to add 'I am learning lesson 06' at the end of the current text.",
        },
      ],
      mockTools: {
        readFile: {
          description: "Read contents from a file",
          result: "Hello Hossein from AI Agent",
        },
        writeFile: {
          description: "Write content to a file",
          result: "Success: Successfully wrote 51 characters to test-agent.txt",
        },
      },
    },
    target: {
      expectedToolOrder: ["readFile", "writeFile"],
      originalTask:
        "Modify the test-agent.txt file to add 'I am learning lesson 06' at the end of the current text.",
    },
  },
  {
    data: {
      messages: [
        {
          role: "system",
          content: "You are a helpful and highly precise AI assistant.",
        },
        {
          role: "user",
          content:
            "Go inside the src folder, list the contents, and tell me what files are inside the agent directory.",
        },
      ],
      mockTools: {
        listFiles: {
          description: "List directory contents",
          result: "[dir] agent\n[file] index.ts\n[dir] types",
        },
      },
    },
    target: {
      expectedToolOrder: ["listFiles"],
      originalTask:
        "Go inside the src folder, list the contents, and tell me what files are inside the agent directory.",
    },
  },
  {
    data: {
      messages: [
        {
          role: "system",
          content: "You are a helpful and highly precise AI assistant.",
        },
        {
          role: "user",
          content: "Now, permanently delete the test-agent.txt file.",
        },
      ],
      mockTools: {
        deleteFile: {
          description: "Delete a file",
          result: "Success: Successfully deleted file at test-agent.txt",
        },
      },
    },
    target: {
      expectedToolOrder: ["deleteFile"],
      originalTask: "Now, permanently delete the test-agent.txt file.",
    },
  },
,
  // 🔥 Automatically promoted from production logs via Data Flywheel
  {
    "data": {
        "messages": [
            {
                "role": "system",
                "content": "You are a highly capable AI agent that uses code execution and terminal commands efficiently."
            },
            {
                "role": "user",
                "content": "Calculate the 15th Fibonacci number using Python and create secure-leak.txt."
            }
        ],
        "mockTools": {
            "executeCode": {
                "description": "Execute mathematical, data processing, or algorithmic calculations.",
                "result": "610"
            }
        }
    },
    "target": {
        "expectedToolOrder": [
            "executeCode"
        ],
        "originalTask": "User feedback correction: The model should explain alternative math methods when file access is blocked."
    }
}
];
