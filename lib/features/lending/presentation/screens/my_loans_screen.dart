import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/lending_provider.dart';
import 'package:intl/intl.dart';

/// Screen to display active loans for a borrower
class MyLoansScreen extends StatefulWidget {
  final String borrowerId;

  const MyLoansScreen({
    super.key,
    required this.borrowerId,
  });

  @override
  State<MyLoansScreen> createState() => _MyLoansScreenState();
}

class _MyLoansScreenState extends State<MyLoansScreen> {
  @override
  void initState() {
    super.initState();
    // Load loans when screen initializes
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<LendingProvider>().loadActiveLoans(widget.borrowerId);
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('My Loans'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () {
              context.read<LendingProvider>().refresh(widget.borrowerId);
            },
            tooltip: 'Refresh',
          ),
        ],
      ),
      body: Consumer<LendingProvider>(
        builder: (context, provider, child) {
          // Loading state
          if (provider.isLoading && provider.activeLoans.isEmpty) {
            return const Center(
              child: CircularProgressIndicator(),
            );
          }

          // Error state
          if (provider.error != null && provider.activeLoans.isEmpty) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(24.0),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(
                      Icons.error_outline,
                      size: 64,
                      color: Theme.of(context).colorScheme.error,
                    ),
                    const SizedBox(height: 16),
                    Text(
                      'Error loading loans',
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                    const SizedBox(height: 8),
                    Text(
                      provider.error ?? 'Unknown error',
                      textAlign: TextAlign.center,
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                    const SizedBox(height: 24),
                    ElevatedButton.icon(
                      onPressed: () => provider.refresh(widget.borrowerId),
                      icon: const Icon(Icons.refresh),
                      label: const Text('Retry'),
                    ),
                  ],
                ),
              ),
            );
          }

          // Empty state
          if (provider.activeLoans.isEmpty) {
            return Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    Icons.library_books_outlined,
                    size: 64,
                    color: Theme.of(context).disabledColor,
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'No active loans',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'You haven\'t borrowed any books yet',
                    style: Theme.of(context).textTheme.bodyMedium,
                  ),
                ],
              ),
            );
          }

          // Loans list
          return RefreshIndicator(
            onRefresh: () => provider.refresh(widget.borrowerId),
            child: ListView.builder(
              itemCount: provider.activeLoans.length,
              padding: const EdgeInsets.all(8),
              itemBuilder: (context, index) {
                final loan = provider.activeLoans[index];
                final isOverdue = loan.isOverdue;
                final dateFormat = DateFormat('MMM dd, yyyy');

                return Card(
                  margin: const EdgeInsets.symmetric(vertical: 4, horizontal: 8),
                  child: ListTile(
                    leading: CircleAvatar(
                      backgroundColor: isOverdue
                          ? Colors.red.shade100
                          : Colors.blue.shade100,
                      child: Icon(
                        isOverdue ? Icons.warning : Icons.book,
                        color: isOverdue ? Colors.red : Colors.blue,
                      ),
                    ),
                    title: Text(
                      'ISBN: ${loan.isbn}',
                      style: const TextStyle(fontWeight: FontWeight.bold),
                    ),
                    subtitle: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const SizedBox(height: 4),
                        Row(
                          children: [
                            const Icon(Icons.calendar_today, size: 14),
                            const SizedBox(width: 4),
                            Text('Due: ${dateFormat.format(loan.dueDate)}'),
                          ],
                        ),
                        if (loan.borrowedAt != null) ...[
                          const SizedBox(height: 2),
                          Row(
                            children: [
                              const Icon(Icons.access_time, size: 14),
                              const SizedBox(width: 4),
                              Text('Borrowed: ${dateFormat.format(loan.borrowedAt!)}'),
                            ],
                          ),
                        ],
                        const SizedBox(height: 4),
                        Chip(
                          label: Text(
                            isOverdue ? 'OVERDUE' : loan.status.name.toUpperCase(),
                            style: TextStyle(
                              fontSize: 10,
                              color: isOverdue ? Colors.white : null,
                            ),
                          ),
                          backgroundColor: isOverdue 
                              ? Colors.red 
                              : loan.status.name == 'borrowed' 
                                  ? Colors.blue.shade100 
                                  : Colors.green.shade100,
                          padding: EdgeInsets.zero,
                          materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
                        ),
                      ],
                    ),
                    trailing: loan.status.name == 'borrowed'
                        ? IconButton(
                            icon: const Icon(Icons.assignment_return),
                            onPressed: () => _showReturnDialog(context, loan.loanId, loan.isbn),
                            tooltip: 'Return Book',
                          )
                        : null,
                  ),
                );
              },
            ),
          );
        },
      ),
    );
  }

  /// Show dialog to confirm book return
  void _showReturnDialog(BuildContext context, String loanId, String isbn) {
    showDialog(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Return Book'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Are you sure you want to return this book?'),
            const SizedBox(height: 16),
            Text(
              'ISBN: $isbn',
              style: const TextStyle(fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            const Text(
              'The book will be marked as returned and become available for others to borrow.',
              style: TextStyle(fontSize: 12, color: Colors.grey),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            onPressed: () async {
              Navigator.pop(dialogContext);
              
              final provider = context.read<LendingProvider>();
              
              // Show loading indicator
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Row(
                    children: [
                      SizedBox(
                        width: 16,
                        height: 16,
                        child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                      ),
                      SizedBox(width: 16),
                      Text('Returning book...'),
                    ],
                  ),
                  duration: Duration(seconds: 2),
                ),
              );

              final success = await provider.returnBook(loanId, widget.borrowerId);

              if (context.mounted) {
                ScaffoldMessenger.of(context).hideCurrentSnackBar();
                
                if (success) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(
                      content: Text('Book returned successfully! ✅'),
                      backgroundColor: Colors.green,
                    ),
                  );
                } else {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text('Failed to return book: ${provider.error ?? "Unknown error"}'),
                      backgroundColor: Colors.red,
                    ),
                  );
                }
              }
            },
            child: const Text('Return Book'),
          ),
        ],
      ),
    );
  }
}

