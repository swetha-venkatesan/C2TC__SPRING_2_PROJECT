import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OrderService } from '../../services/order.service';
import { Order } from '../../models/order.model';

@Component({
  selector: 'app-order-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './order-list.component.html',
  styleUrls: ['./order-list.component.css']
})
export class OrderListComponent implements OnInit {
  orders: Order[] = [];
  filteredOrders: Order[] = [];
  selectedOrder: Order | null = null;
  isEditing = false;
  isLoading = false;
  
  // Search & Filter
  searchTerm: string = '';
  filterStatus: string = 'ALL';
  
  // Sorting
  sortColumn: string = 'orderId';
  sortDirection: 'asc' | 'desc' = 'asc';
  
  newOrder: Order = {
    productName: '',
    quantity: 0,
    price: 0,
    orderStatus: 'PENDING'
  };

  statusOptions = ['ALL', 'PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

  constructor(private orderService: OrderService) { }

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    this.isLoading = true;
    this.orderService.getAllOrders().subscribe({
      next: (data) => {
        this.orders = data;
        this.applyFilters();
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading orders:', err);
        this.showToast('Failed to load orders', 'error');
        this.isLoading = false;
      }
    });
  }

  createOrder(): void {
    if (this.validateOrder(this.newOrder)) {
      this.isLoading = true;
      this.orderService.createOrder(this.newOrder).subscribe({
        next: (data) => {
          this.orders.push(data);
          this.applyFilters();
          this.resetForm();
          this.isLoading = false;
          this.showToast('Order created successfully!', 'success');
        },
        error: (err) => {
          console.error('Error creating order:', err);
          this.showToast('Failed to create order', 'error');
          this.isLoading = false;
        }
      });
    }
  }

  editOrder(order: Order): void {
    this.selectedOrder = { ...order };
    this.isEditing = true;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  updateOrder(): void {
    if (this.selectedOrder && this.selectedOrder.orderId && this.validateOrder(this.selectedOrder)) {
      this.isLoading = true;
      this.orderService.updateOrder(this.selectedOrder.orderId, this.selectedOrder).subscribe({
        next: (data) => {
          const index = this.orders.findIndex(o => o.orderId === data.orderId);
          if (index !== -1) {
            this.orders[index] = data;
          }
          this.applyFilters();
          this.cancelEdit();
          this.isLoading = false;
          this.showToast('Order updated successfully!', 'success');
        },
        error: (err) => {
          console.error('Error updating order:', err);
          this.showToast('Failed to update order', 'error');
          this.isLoading = false;
        }
      });
    }
  }

  deleteOrder(id: number | undefined): void {
    if (id && confirm('Are you sure you want to delete this order?')) {
      this.isLoading = true;
      this.orderService.deleteOrder(id).subscribe({
        next: () => {
          this.orders = this.orders.filter(o => o.orderId !== id);
          this.applyFilters();
          this.isLoading = false;
          this.showToast('Order deleted successfully!', 'success');
        },
        error: (err) => {
          console.error('Error deleting order:', err);
          this.showToast('Failed to delete order', 'error');
          this.isLoading = false;
        }
      });
    }
  }

  // SEARCH & FILTER
  applyFilters(): void {
    let result = [...this.orders];

    // Apply status filter
    if (this.filterStatus !== 'ALL') {
      result = result.filter(order => order.orderStatus === this.filterStatus);
    }

    // Apply search filter
    if (this.searchTerm.trim()) {
      const searchLower = this.searchTerm.toLowerCase();
      result = result.filter(order => 
        order.productName.toLowerCase().includes(searchLower) ||
        order.orderId?.toString().includes(searchLower)
      );
    }

    // Apply sorting
    result = this.sortOrders(result);

    this.filteredOrders = result;
  }

  onSearchChange(): void {
    this.applyFilters();
  }

  onFilterChange(): void {
    this.applyFilters();
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.filterStatus = 'ALL';
    this.applyFilters();
  }

  // SORTING
  sortOrders(orders: Order[]): Order[] {
    return orders.sort((a, b) => {
      let aValue: any;
      let bValue: any;

      switch (this.sortColumn) {
        case 'orderId':
          aValue = a.orderId || 0;
          bValue = b.orderId || 0;
          break;
        case 'productName':
          aValue = a.productName.toLowerCase();
          bValue = b.productName.toLowerCase();
          break;
        case 'quantity':
          aValue = a.quantity;
          bValue = b.quantity;
          break;
        case 'price':
          aValue = a.price;
          bValue = b.price;
          break;
        case 'total':
          aValue = a.quantity * a.price;
          bValue = b.quantity * b.price;
          break;
        case 'orderStatus':
          aValue = a.orderStatus.toLowerCase();
          bValue = b.orderStatus.toLowerCase();
          break;
        default:
          return 0;
      }

      if (aValue < bValue) {
        return this.sortDirection === 'asc' ? -1 : 1;
      }
      if (aValue > bValue) {
        return this.sortDirection === 'asc' ? 1 : -1;
      }
      return 0;
    });
  }

  sort(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
    this.applyFilters();
  }

  getSortIcon(column: string): string {
    if (this.sortColumn !== column) {
      return '⇅';
    }
    return this.sortDirection === 'asc' ? '↑' : '↓';
  }

  // TOAST NOTIFICATIONS
  showToast(message: string, type: 'success' | 'error'): void {
    const toast = document.createElement('div');
    toast.className = `toast-notification ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('show');
    }, 100);

    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => {
        document.body.removeChild(toast);
      }, 300);
    }, 3000);
  }

  cancelEdit(): void {
    this.selectedOrder = null;
    this.isEditing = false;
  }

  resetForm(): void {
    this.newOrder = {
      productName: '',
      quantity: 0,
      price: 0,
      orderStatus: 'PENDING'
    };
  }

  validateOrder(order: Order): boolean {
    if (!order.productName || order.productName.trim() === '') {
      this.showToast('Product name is required', 'error');
      return false;
    }
    if (order.quantity <= 0) {
      this.showToast('Quantity must be greater than 0', 'error');
      return false;
    }
    if (order.price <= 0) {
      this.showToast('Price must be greater than 0', 'error');
      return false;
    }
    return true;
  }

  // STATISTICS
  getTotalOrders(): number {
    return this.filteredOrders.length;
  }

  getTotalRevenue(): number {
    return this.filteredOrders.reduce((sum, order) => sum + (order.quantity * order.price), 0);
  }

  getStatusCount(status: string): number {
    return this.orders.filter(order => order.orderStatus === status).length;
  }
}
